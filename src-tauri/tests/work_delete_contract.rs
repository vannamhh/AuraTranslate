//! Contract for deleting a whole Work from the Library: the folder goes, the index entry and the
//! orphan row go with it, and an open Work is closed first.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

use auratranslate_lib::commands::aiprompt::AiCallRecordsState;
use auratranslate_lib::commands::chapter::delete_chapter;
use auratranslate_lib::commands::library::{delete_work, delete_work_in_app};
use auratranslate_lib::commands::project::{
    AppendInProgressGuard, AppendInProgressState, OpenWork, OpenWorkState, create_work_from_text,
    wire,
};
use auratranslate_lib::commands::tm::{PendingTmxImport, PendingTmxImportState};
use auratranslate_lib::core::i18n::MessageKey;
use auratranslate_lib::core::library::indexer::{Indexer, WorkQuery};
use auratranslate_lib::core::scope::save_value;
use auratranslate_lib::core::store::{Store, StoreSpec, Transaction};
use auratranslate_lib::core::tm::TmTier;
use tauri::Manager as _;
use tauri::test::{MockRuntime, mock_builder, mock_context, noop_assets};

static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

fn temp_dir(tag: &str) -> PathBuf {
    let n = NEXT_DIR.fetch_add(1, Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!(
        "auratranslate-work-delete-{}-{}-{}",
        std::process::id(),
        tag,
        n
    ));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap_or_else(|e| panic!("tao {}: {e}", dir.display()));
    dir
}

fn cleanup(dir: &Path) {
    let _ = fs::remove_dir_all(dir);
}

fn make_work(root: &Path, name: &str) -> OpenWork {
    create_work_from_text(root, name, "zh", "", "Chuong mot.".to_owned()).expect("tao tac pham")
}

fn insert_segment(open: &OpenWork, target: &str) {
    let chapter_id = open.chapter_id.expect("Chuong dang mo");
    let target = target.to_owned();
    open.store
        .write(move |tx: &Transaction<'_>| {
            tx.execute(
                "INSERT INTO segment (chapter_id, ord, source_text, target_text, \
                 is_paragraph_end, is_target_paragraph_end, retired_at, status, is_omitted, \
                 translation_origin, created_at, updated_at) \
                 VALUES (?1, 1, 'nguon', ?2, 0, 0, NULL, 'draft', 0, '', \
                 '2026-11-14T00:00:00.000Z', '2026-11-14T00:00:00.000Z')",
                (chapter_id, &target),
            )
        })
        .expect("insert segment");
}

fn in_library(indexer: &Indexer, work_id: &str) -> bool {
    indexer
        .list_works(WorkQuery::default())
        .expect("works")
        .works
        .iter()
        .any(|w| w.work_id == work_id)
}

struct Fixture {
    root: PathBuf,
    side: PathBuf,
    app: tauri::App<MockRuntime>,
}

impl Fixture {
    fn new(tag: &str) -> Self {
        let root = temp_dir(tag);
        let side = temp_dir(&format!("{tag}-side"));
        let global = Store::open(StoreSpec::global(side.join("global.db"))).expect("global");
        save_value(
            &global,
            "app_config",
            "library_root",
            &root.display().to_string(),
        )
        .expect("library_root");
        let indexer = Indexer::open(side.join("library-index.db")).expect("indexer");
        let app = mock_builder()
            .build(mock_context(noop_assets()))
            .expect("app");
        app.manage(global);
        app.manage(indexer);
        app.manage(OpenWorkState::new(None));
        app.manage(AppendInProgressState::default());
        app.manage(AiCallRecordsState::default());
        Self { root, side, app }
    }

    fn rebuild(&self) {
        let global = self.app.state::<Store>();
        self.app
            .state::<Indexer>()
            .rebuild(&self.root, Some(&global))
            .expect("rebuild");
    }

    fn open_work_id(&self) -> Option<String> {
        self.app
            .state::<OpenWorkState>()
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .as_ref()
            .map(|open| open.meta.work_id.clone())
    }

    fn create_indexed_closed(&self, name: &str) -> (PathBuf, String) {
        let work = make_work(&self.root, name);
        let found = (work.dir.clone(), work.meta.work_id.clone());
        work.store.close();
        drop(work);
        self.rebuild();
        found
    }

    fn open_through_wire(&self, work_id: &str) {
        wire::open_work(self.app.handle().clone(), work_id.to_owned()).expect("mo qua duong that");
    }

    fn open_is_none(&self) -> bool {
        self.app
            .state::<OpenWorkState>()
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .is_none()
    }

    fn assert_gone(&self, dir: &Path, work_id: &str) {
        assert!(!dir.exists(), "thu muc .atproj con tren dia");
        assert!(!in_library(&self.app.state::<Indexer>(), work_id));
        let global = self.app.state::<Store>();
        let orphans = self
            .app
            .state::<Indexer>()
            .list_orphans(Some(&global))
            .expect("orphans");
        assert!(orphans.iter().all(|o| o.work_id != work_id), "{orphans:?}");
    }

    fn finish(self) {
        cleanup(&self.root);
        cleanup(&self.side);
    }
}

#[test]
fn a_closed_work_loses_its_folder_its_card_and_leaves_no_orphan() {
    let fixture = Fixture::new("closed");
    let work = make_work(&fixture.root, "Dong Han");
    let (dir, work_id) = (work.dir.clone(), work.meta.work_id.clone());
    work.store.close();
    drop(work);
    fixture.rebuild();
    assert!(in_library(&fixture.app.state::<Indexer>(), &work_id));

    delete_work_in_app(fixture.app.handle(), &work_id).expect("xoa Tac pham dong");

    fixture.assert_gone(&dir, &work_id);
    fixture.finish();
}

#[test]
fn an_open_work_is_closed_cleared_and_deleted_while_another_open_work_is_left_alone() {
    let fixture = Fixture::new("open");
    let open = make_work(&fixture.root, "Dang Mo");
    let (dir, work_id) = (open.dir.clone(), open.meta.work_id.clone());
    insert_segment(&open, "da dich");
    fixture.rebuild();
    *fixture
        .app
        .state::<OpenWorkState>()
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner) = Some(open);
    fixture
        .app
        .manage(PendingTmxImportState::new(Some(PendingTmxImport {
            tier: TmTier::Work,
            pairs: Vec::new(),
            work_id: Some(work_id.clone()),
            already_count: 0,
        })));

    let other = make_work(&fixture.root, "Khac");
    let other_id = other.meta.work_id.clone();
    other.store.close();
    drop(other);
    fixture.rebuild();
    delete_work_in_app(fixture.app.handle(), &other_id).expect("xoa Tac pham khac");
    assert!(
        !fixture.open_is_none(),
        "xoa Tac pham khac khong dong Tac pham dang mo"
    );

    delete_work_in_app(fixture.app.handle(), &work_id).expect("xoa Tac pham dang mo");

    assert!(fixture.open_is_none());
    assert!(
        fixture
            .app
            .state::<PendingTmxImportState>()
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .is_none(),
        "lo nhap TMX tang Work bi don"
    );
    fixture.assert_gone(&dir, &work_id);
    fixture.finish();
}

#[test]
fn a_work_with_zero_visible_chapters_and_a_soft_deleted_one_can_be_deleted() {
    let fixture = Fixture::new("zero");
    let mut state = Some(make_work(&fixture.root, "Khong Chuong"));
    let (dir, work_id, only) = {
        let open = state.as_ref().expect("open");
        insert_segment(open, "da dich");
        (
            open.dir.clone(),
            open.meta.work_id.clone(),
            open.chapter_id.expect("chapter"),
        )
    };
    let (_, removed) = delete_chapter(&mut state, only).expect("xoa mem");
    assert!(removed.is_none(), "Tac pham con hang chapter_deleted");
    state.take().expect("open").store.close();
    fixture.rebuild();
    assert!(in_library(&fixture.app.state::<Indexer>(), &work_id));

    delete_work_in_app(fixture.app.handle(), &work_id).expect("xoa");

    fixture.assert_gone(&dir, &work_id);
    fixture.finish();
}

#[test]
fn a_work_being_appended_to_is_refused_and_nothing_is_touched() {
    let fixture = Fixture::new("append");
    let work = make_work(&fixture.root, "Dang Noi");
    let (dir, work_id) = (work.dir.clone(), work.meta.work_id.clone());
    work.store.close();
    drop(work);
    fixture.rebuild();

    let err = {
        let append = fixture.app.state::<AppendInProgressState>();
        let _guard = AppendInProgressGuard::new(&append, work_id.clone());
        delete_work_in_app(fixture.app.handle(), &work_id).expect_err("phai tu choi")
    };

    assert_eq!(err.message_key(), MessageKey::WorkDeleteAppendInProgress);
    assert!(dir.join("project.db").exists());
    assert!(in_library(&fixture.app.state::<Indexer>(), &work_id));

    delete_work_in_app(fixture.app.handle(), &work_id).expect("het noi thi xoa duoc");
    fixture.assert_gone(&dir, &work_id);
    fixture.finish();
}

#[test]
fn a_folder_that_cannot_be_deleted_is_an_error_and_an_open_work_is_already_closed() {
    let fixture = Fixture::new("refused");
    let open = make_work(&fixture.root, "Khong Xoa Duoc");
    let (dir, work_id) = (open.dir.clone(), open.meta.work_id.clone());
    fixture.rebuild();
    let taken = open;
    taken.store.close();
    cleanup(&dir);
    fs::write(&dir, b"not a folder").expect("tao tep chan");

    let err = delete_work(
        &work_id,
        Some(taken),
        Some(&fixture.app.state::<Indexer>()),
        Some(&fixture.app.state::<Store>()),
        Some(&fixture.root),
    )
    .expect_err("phai bao loi");

    assert_eq!(err.message_key(), MessageKey::WorkLibraryDeleteFailed);
    assert_eq!(err.code(), "work.delete_failed");
    assert!(dir.exists(), "khong xoa gi khi that bai");
    let _ = fs::remove_file(&dir);
    fixture.finish();
}

#[test]
fn a_work_missing_from_the_index_is_not_found_and_nothing_is_deleted() {
    let fixture = Fixture::new("unknown");
    let work = make_work(&fixture.root, "Chua Vao Chi Muc");
    let dir = work.dir.clone();
    work.store.close();
    drop(work);

    let err = delete_work_in_app(fixture.app.handle(), "id-khong-co").expect_err("not found");

    assert_eq!(err.message_key(), MessageKey::LibraryWorkNotFound);
    assert!(dir.exists());
    fixture.finish();
}

#[test]
fn a_folder_already_gone_counts_as_deleted() {
    let fixture = Fixture::new("gone");
    let (dir, work_id) = fixture.create_indexed_closed("Da Mat");
    cleanup(&dir);

    delete_work_in_app(fixture.app.handle(), &work_id).expect("coi nhu da xoa");

    fixture.assert_gone(&dir, &work_id);
    fixture.finish();
}

#[test]
fn an_index_row_pointing_at_a_moved_folder_deletes_nothing_and_the_rebuild_finds_it_again() {
    let fixture = Fixture::new("moved");
    let (dir, work_id) = fixture.create_indexed_closed("Da Doi Cho");
    let moved = fixture.root.join("Cho Moi.atproj");
    fs::rename(&dir, &moved).expect("doi cho");

    let err = delete_work_in_app(fixture.app.handle(), &work_id).expect_err("khong tim thay");

    assert_eq!(err.message_key(), MessageKey::LibraryWorkNotFound);
    assert!(moved.join("project.db").exists(), "thu muc that con nguyen");
    let indexed = fixture
        .app
        .state::<Indexer>()
        .find_work(&work_id)
        .expect("find_work")
        .expect("Tac pham co mat sau khi dung lai chi muc");
    assert_eq!(indexed.atproj_path, moved);
    fixture.finish();
}

#[test]
fn a_closed_work_whose_folder_cannot_be_deleted_reports_the_library_message_and_keeps_the_error_code()
 {
    let fixture = Fixture::new("closed-refused");
    let (dir, work_id) = fixture.create_indexed_closed("Dong Khong Xoa Duoc");
    cleanup(&dir);
    fs::write(&dir, b"not a folder").expect("tao tep chan");

    let err = delete_work_in_app(fixture.app.handle(), &work_id).expect_err("phai bao loi");

    assert_eq!(err.message_key(), MessageKey::WorkLibraryDeleteFailed);
    assert_eq!(err.code(), "work.delete_failed");
    let _ = fs::remove_file(&dir);
    fixture.finish();
}

#[test]
fn deleting_an_open_work_leaves_its_assets_in_scope_for_a_work_recreated_under_the_same_name() {
    let fixture = Fixture::new("recreate");
    let (dir, work_id) = fixture.create_indexed_closed("Cung Ten");
    fixture.open_through_wire(&work_id);

    delete_work_in_app(fixture.app.handle(), &work_id).expect("xoa Tac pham dang mo");
    assert!(fixture.open_is_none());

    let (again_dir, again_id) = fixture.create_indexed_closed("Cung Ten");
    assert_eq!(again_dir, dir, "cung ten thi cung duong dan");
    fixture.open_through_wire(&again_id);

    assert!(
        fixture
            .app
            .asset_protocol_scope()
            .is_allowed(again_dir.join("assets").join("a.png")),
        "Tac pham tao lai cung ten phai doc duoc anh cua no"
    );
    fixture.finish();
}

#[test]
fn an_open_work_being_appended_to_is_refused_and_stays_open() {
    let fixture = Fixture::new("open-append");
    let (dir, work_id) = fixture.create_indexed_closed("Dang Mo Dang Noi");
    fixture.open_through_wire(&work_id);

    let err = {
        let append = fixture.app.state::<AppendInProgressState>();
        let _guard = AppendInProgressGuard::new(&append, work_id.clone());
        delete_work_in_app(fixture.app.handle(), &work_id).expect_err("phai tu choi")
    };

    assert_eq!(err.message_key(), MessageKey::WorkDeleteAppendInProgress);
    assert_eq!(fixture.open_work_id().as_deref(), Some(work_id.as_str()));
    assert!(dir.join("project.db").exists());
    fixture.finish();
}
