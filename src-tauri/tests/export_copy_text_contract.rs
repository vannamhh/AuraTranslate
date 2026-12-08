//! Hợp đồng của lệnh sao chép bản dịch (FR163): cùng cách ghép đoạn với `.txt`, chữ thuần, kho không đổi.

use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};

use thoixao_lib::commands::export::{ExportCopyText, ExportedFile, export_copy_text, export_text};
use thoixao_lib::commands::project::{OpenWork, create_work_from_text};
use thoixao_lib::core::export::{Attribution, ExportContent};
use thoixao_lib::core::export::{ExportScope, ImageMode, TextFormat};
use thoixao_lib::core::store::Transaction;

static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

fn temp_dir(tag: &str) -> PathBuf {
    let n = NEXT_DIR.fetch_add(1, Ordering::Relaxed);
    let dir =
        std::env::temp_dir().join(format!("thoixao-copy-{}-{}-{}", std::process::id(), tag, n));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap_or_else(|e| panic!("tao {}: {e}", dir.display()));
    dir
}

struct Seg {
    source: &'static str,
    target: &'static str,
    target_end: bool,
    omitted: bool,
    role: Option<&'static str>,
}

fn seg(source: &'static str, target: &'static str) -> Seg {
    Seg {
        source,
        target,
        target_end: true,
        omitted: false,
        role: None,
    }
}

fn flagged(source: &'static str, target: &'static str, target_end: bool) -> Seg {
    Seg {
        target_end,
        ..seg(source, target)
    }
}

fn role(kind: &'static str, target: &'static str) -> Seg {
    Seg {
        role: Some(kind),
        ..seg("goc", target)
    }
}

struct Fixture {
    open: OpenWork,
    first: i64,
    root: PathBuf,
    out: PathBuf,
}

fn fixture(tag: &str, title: Option<&str>, segs: Vec<Seg>) -> Fixture {
    let root = temp_dir(tag);
    let out = temp_dir(&format!("{tag}-out"));
    let open = create_work_from_text(&root, "Tac Pham", "zh", "", "Chuong mot.".to_owned())
        .expect("tao tac pham");
    open.store
        .write(|tx: &Transaction<'_>| tx.execute("DELETE FROM segment", []))
        .expect("xoa segment");
    let first = open.chapter_id.expect("open chapter");
    let title = title.map(str::to_owned);
    open.store
        .write(move |tx: &Transaction<'_>| {
            tx.execute(
                "UPDATE chapter SET title = ?1 WHERE id = ?2",
                (title, first),
            )
        })
        .expect("dat tieu de");
    open.store
        .write(move |tx: &Transaction<'_>| {
            for (i, s) in segs.iter().enumerate() {
                tx.execute(
                    "INSERT INTO segment (chapter_id, ord, source_text, is_paragraph_end, target_text, \
                     is_target_paragraph_end, created_at, updated_at, status, is_omitted, role) \
                     VALUES (?1, ?2, ?3, 1, ?4, ?5, 't', 't', 'draft', ?6, ?7)",
                    rusqlite::params![
                        first,
                        i64::try_from(i).unwrap_or(0) + 1,
                        s.source,
                        s.target,
                        i64::from(s.target_end),
                        i64::from(s.omitted),
                        s.role
                    ],
                )?;
            }
            Ok(())
        })
        .expect("chen segment that bai");
    Fixture {
        open,
        first,
        root,
        out,
    }
}

impl Fixture {
    fn asset(&self, file_name: &str, source_url: Option<&str>, anchor: i64) {
        let (file_name, source_url, chapter_id) = (
            file_name.to_owned(),
            source_url.map(str::to_owned),
            self.first,
        );
        self.open
            .store
            .write(move |tx: &Transaction<'_>| {
                tx.execute(
                    "INSERT INTO asset (chapter_id, file_name, source_url, anchor_after_segment_ord, byte_len, \
                     content_type, created_at) VALUES (?1, ?2, ?3, ?4, 10, 'image/jpeg', 't')",
                    rusqlite::params![chapter_id, file_name, source_url, anchor],
                )?;
                Ok(())
            })
            .expect("chen asset");
    }

    fn run(&self, mode: ImageMode, format: TextFormat) -> (ExportedFile, String) {
        let file = export_text(
            Some(&self.open),
            &ExportScope::Work,
            mode,
            format,
            &ExportContent::default(),
            None,
            &self.out.join(if format == TextFormat::Plain {
                "Tac Pham.txt"
            } else {
                "Tac Pham.md"
            }),
        )
        .expect("xuat");
        let text = fs::read_to_string(&file.path).expect("doc tep");
        (file, text)
    }

    fn finish(self) {
        let dir = self.open.dir.clone();
        drop(self.open);
        let _ = fs::remove_dir_all(&dir);
        let _ = fs::remove_dir_all(&self.root);
        let _ = fs::remove_dir_all(&self.out);
    }
}

impl Fixture {
    fn copy(&self, scope: &ExportScope, curly: bool) -> ExportCopyText {
        export_copy_text(Some(&self.open), scope, curly, None).expect("chep")
    }

    fn txt_body(&self) -> String {
        let (_, txt) = self.run(ImageMode::Link, TXT);
        txt
    }

    fn targets(&self) -> Vec<String> {
        self.open
            .store
            .read(|conn| {
                let mut stmt = conn.prepare("SELECT target_text FROM segment ORDER BY id")?;
                let rows = stmt.query_map([], |row| row.get::<_, String>(0))?;
                rows.collect()
            })
            .expect("doc target")
    }

    fn second_chapter(&self, title: &str, target: &str) -> i64 {
        let (title, target) = (title.to_owned(), target.to_owned());
        self.open
            .store
            .write(move |tx: &Transaction<'_>| {
                tx.execute(
                    "INSERT INTO chapter (ord, title, source_text, status, created_at, updated_at) \
                     SELECT 2, ?1, '', status, created_at, updated_at FROM chapter LIMIT 1",
                    [title],
                )?;
                let id = tx.last_insert_rowid();
                tx.execute(
                    "INSERT INTO segment (chapter_id, ord, source_text, is_paragraph_end, target_text, \
                     is_target_paragraph_end, created_at, updated_at, status, is_omitted) \
                     VALUES (?1, 1, 'g', 1, ?2, 1, 't', 't', 'confirmed', 0)",
                    rusqlite::params![id, target],
                )?;
                Ok(id)
            })
            .expect("chuong hai")
    }
}

const TXT: TextFormat = TextFormat::Plain;

#[test]
fn paragraphs_match_the_txt_body_and_drop_omitted_and_untranslated_segments() {
    let omitted = Seg {
        omitted: true,
        ..seg("b", "tB")
    };
    let f = fixture(
        "para",
        Some("Mo dau"),
        vec![
            flagged("a", "t1", false),
            omitted,
            seg("c", "t2\nt3"),
            seg("d", " "),
            seg("e", "t4"),
        ],
    );
    let copy = f.copy(&ExportScope::Work, false);
    assert_eq!(copy.text, "t1\n\nt2\n\nt3\n\nt4");
    assert_eq!(f.txt_body(), "Mo dau\n\nt1\n\nt2\n\nt3\n\nt4\n");
    assert_eq!(
        f.txt_body().split_once("\n\n").map(|(_, b)| b.trim_end()),
        Some(copy.text.as_str())
    );
    assert_eq!(
        (
            copy.chapters,
            copy.translated,
            copy.unconfirmed,
            copy.untranslated
        ),
        (1, 3, 3, 1)
    );
    f.finish();
}

#[test]
fn an_image_with_a_link_leads_its_caption_and_one_without_keeps_only_the_caption() {
    let f = fixture(
        "images",
        Some("T"),
        vec![
            seg("p", "Hello"),
            role("alt", "Anh dep"),
            role("caption", "Chu thich"),
            seg("q", "Sau"),
        ],
    );
    f.asset("a.jpg", Some("https://x.test/a.jpg"), 1);
    let copy = f.copy(&ExportScope::Work, false);
    assert_eq!(
        copy.text,
        "Hello\n\n[Ảnh: Anh dep] https://x.test/a.jpg\nChu thich\n\nSau"
    );
    assert_eq!(copy.images_without_link, 0);
    f.finish();

    let f = fixture(
        "images-nolink",
        Some("T"),
        vec![
            seg("p", "Hello"),
            role("alt", "Anh"),
            role("caption", "Chu thich"),
        ],
    );
    f.asset("a.jpg", Some("https://x.test/a.jpg"), 1);
    f.asset("b.jpg", None, 1);
    let copy = f.copy(&ExportScope::Work, false);
    assert!(
        !copy.text.contains("b.jpg") && !copy.text.contains("a.jpg\n\n"),
        "{}",
        copy.text
    );
    assert!(
        copy.text.contains("[Ảnh: Anh] https://x.test/a.jpg"),
        "{}",
        copy.text
    );
    assert_eq!(copy.images_without_link, 1);
    f.finish();
}

#[test]
fn curly_quotes_follow_the_flag_and_the_store_is_untouched() {
    let f = fixture("curly", Some("T"), vec![seg("p", "Ong noi: \"Chao\".")]);
    let before = f.targets();
    assert_eq!(f.copy(&ExportScope::Work, true).text, "Ong noi: “Chao”.");
    assert_eq!(f.copy(&ExportScope::Work, false).text, "Ong noi: \"Chao\".");
    assert_eq!(f.targets(), before);
    f.finish();
}

#[test]
fn one_chapter_with_attribution_and_straight_quotes_has_the_credit_then_the_body_and_no_heading() {
    let f = fixture("one", Some("Mot"), vec![seg("p", "Ong noi: \"Chao\".")]);
    let one = ExportScope::Chapters {
        chapter_ids: vec![f.first],
    };
    let copy = export_copy_text(
        Some(&f.open),
        &one,
        false,
        Some(&Attribution {
            translator: Some("Nam".to_owned()),
        }),
    )
    .expect("chep");
    assert_eq!(copy.text, "Người dịch: Nam\n\nOng noi: \"Chao\".");
    f.finish();
}

#[test]
fn several_chapters_get_headings_and_attribution_a_single_one_gets_neither_heading() {
    let f = fixture("multi", Some("Mot"), vec![seg("p", "A")]);
    f.second_chapter("Hai", "B");
    let copy = f.copy(&ExportScope::Work, false);
    assert_eq!(copy.text, "Mot\n\nA\n\nHai\n\nB");
    assert_eq!(copy.chapters, 2);
    assert_eq!((copy.translated, copy.unconfirmed), (2, 1));

    let one = ExportScope::Chapters {
        chapter_ids: vec![f.first],
    };
    assert_eq!(f.copy(&one, false).text, "A");

    let with_name = export_copy_text(
        Some(&f.open),
        &ExportScope::Work,
        false,
        Some(&Attribution {
            translator: Some("Nam".to_owned()),
        }),
    )
    .expect("chep");
    assert_eq!(
        with_name.text,
        "Người dịch: Nam\n\nMot\n\nA\n\nNgười dịch: Nam\n\nHai\n\nB"
    );
    f.finish();
}

#[test]
fn nothing_translated_reports_zero_and_errors_are_the_named_ones() {
    let f = fixture("empty", Some("T"), vec![seg("p", " "), seg("q", "")]);
    let copy = f.copy(&ExportScope::Work, false);
    assert_eq!(
        (copy.translated, copy.untranslated, copy.text.as_str()),
        (0, 2, "")
    );
    let code = |open: Option<&OpenWork>, scope: ExportScope| {
        export_copy_text(open, &scope, false, None)
            .expect_err("phai loi")
            .code()
            .to_owned()
    };
    assert_eq!(
        code(
            Some(&f.open),
            ExportScope::Chapters {
                chapter_ids: vec![]
            }
        ),
        "export.scope_empty"
    );
    assert_eq!(
        code(
            Some(&f.open),
            ExportScope::Chapters {
                chapter_ids: vec![9_999]
            }
        ),
        "segment.chapter_not_found"
    );
    assert_eq!(code(None, ExportScope::Work), "work.none_open");
    f.finish();
}
