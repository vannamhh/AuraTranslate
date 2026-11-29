//! Mọi hàng của I/O Matrix của spec 4.7 (Xem prompt cuối cùng đã gửi) —
//! `commands::aiprompt::{assemble_and_record_prompt, read_last_assembled_prompt}` cộng hình
//! dạng WIRE (`AssembledPromptWire`/`InjectionLedgerWire`/…) mà Story 4.8 và màn hình soi
//! prompt cùng đọc.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! VÌ SAO TỆP NÀY, KHÔNG THÊM VÀO `ai_rag_contract.rs`
//! ─────────────────────────────────────────────────────────────────────────────
//! `ai_rag_contract.rs` canh HAI HÀM của `core::ai::rag` (`gather_glossary_context`/
//! `assemble_prompt`) — hàm THUẦN/TẠP tách rời, không `Store`/`OpenWork` thật, không bản ghi
//! phiên. Tệp này canh TẦNG LỆNH của Story 4.7: `commands::aiprompt::assemble_and_record_prompt`/
//! `read_last_assembled_prompt` — chỗ DUY NHẤT resolve bộ prompt hai tầng, đọc Chương THẬT,
//! chọn đúng segment, GHI/ĐỌC bản ghi phiên, và ánh xạ ra hình dạng WIRE (`serde::Serialize`)
//! mà webview thực sự nhận. Một ca ở `ai_rag_contract.rs` không hề chạm `AssembledPromptWire`
//! hay `LastAssembledPromptState` — hai lớp khác nhau, hai tệp khác nhau.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! 🔴 BA-TRẠNG-THÁI ĐỨNG TRƯỚC — đúng rationale của Phase 4 (spec, Tasks & Acceptance)
//! ─────────────────────────────────────────────────────────────────────────────
//! `NotAsked` khác `Asked` rỗng là lớp lỗi TRUNG TÂM của dự án (root `AGENTS.md`: rỗng im
//! lặng) và không gate nào canh nó qua TẦNG DÂY (wire) — `ai_rag_contract.rs` canh nó ở tầng
//! `core::ai::rag` THUẦN, nhưng một bản ánh xạ `From<GlossaryInjectionStatus>` cẩu thả (gộp
//! `NotAsked`/`Asked{injected: vec![]}` thành cùng một hình dạng trên dây) sẽ không bị bắt ở
//! đó — chỉ bị bắt Ở ĐÂY, nơi `AssembledPromptWire` thật được đọc lại. Vì vậy: cặp Marker
//! absent/Asked-nothing-matched, rồi TM never built, rồi cặp Nothing-recorded-yet/Empty-body
//! — đúng thứ tự BA cặp ba-trạng-thái mà Phase 4's task đòi đứng TRƯỚC, để chứng minh sự
//! phân biệt số nhiều đó sống sót qua đúng LỚP dây, không chỉ qua nội bộ Rust.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! ⚠️ SO SÁNH TRÊN TRƯỜNG CỤ THỂ, KHÔNG CHỈ "danh sách không rỗng"
//! ─────────────────────────────────────────────────────────────────────────────
//! Root `AGENTS.md`/`src-tauri/AGENTS.md`: "A case that passes on both the injected and the
//! suppressed list guards neither" và "an assert that holds on both branches guards
//! neither". Mọi ca dưới đây đối chiếu ĐÚNG `tier`/`start`/`end`/`translation` của TỪNG dòng —
//! không chỉ độ dài danh sách.
//!
//! Dựng fixture qua `create_work_from_text`/`add_manual_term`/`prompt_set_create` — đúng khuôn
//! `ai_rag_contract.rs`/`glossary_marks_contract.rs`/`segment_contract.rs`.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

use auratranslate_lib::commands::aiprompt::{
    GlossaryTierWire, LastAssembledPromptState, PromptPieceKindWire, PromptPieceWire, TmRowsCache,
    assemble_and_record_prompt, assemble_and_record_prompt_with_tm,
    clear_last_assembled_prompt_on_work_close, read_last_assembled_prompt,
    read_record_or_report_unmanaged,
};
use auratranslate_lib::commands::config::put_config;
use auratranslate_lib::commands::project::{OpenWork, create_work_from_text};
use auratranslate_lib::commands::promptset::{PromptSetTierWire, prompt_set_create};
use auratranslate_lib::commands::segment::{read_open_chapter_segments, set_segment_omitted};
use auratranslate_lib::core::ai::batch::{TM_BLOCK_LEAD, system_with_variant_format};
use auratranslate_lib::core::glossary::{Category, GlossaryTier, add_manual_term};
use auratranslate_lib::core::i18n::MessageKey;
use auratranslate_lib::core::promptset::{PromptSetKind, PromptSetTier};
use auratranslate_lib::core::store::{Store, StoreSpec};
use auratranslate_lib::core::tm::{PairOrigin, insert_pair};

static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

fn temp_dir(tag: &str) -> PathBuf {
    let n = NEXT_DIR.fetch_add(1, Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!(
        "auratranslate-ai-prompt-{}-{}-{}",
        std::process::id(),
        tag,
        n
    ));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap_or_else(|e| panic!("tao {}: {e}", dir.display()));
    dir
}

fn segment_block(source: &str) -> String {
    format!("<<<SEGMENT 1\n{source}\nSEGMENT>>>")
}

fn cleanup(dir: &Path) {
    let _ = fs::remove_dir_all(dir);
}

fn open_global(dir: &Path) -> Store {
    Store::open(StoreSpec::global(dir.join("global.db"))).expect("mo global.db")
}

/// Đúng khuôn `glossary_marks_contract.rs`/`segment_contract.rs` — `create_work_from_text` là
/// chỗ SẢN PHẨM DUY NHẤT dựng một `OpenWork` với `ScopeResolver::with_work(...)` thật.
fn open_work(root: &Path, tag: &str, lang: &str, text: &str) -> OpenWork {
    create_work_from_text(root, tag, lang, "", text.to_owned())
        .unwrap_or_else(|e| panic!("tao Tac pham that bai: {e:?}"))
}

/// Bản ghi phiên RỖNG, mới — đúng khuôn `commands::aiprompt::LastAssembledPromptState::new(None)`
/// (`lib.rs::open_work_slot`), dựng tay ở đây vì test không chạy qua Tauri `app.manage`.
fn fresh_record() -> LastAssembledPromptState {
    std::sync::Mutex::new(None)
}

// ═════════════════════════════════════════════════════════════════════════════════
// Cặp ba-trạng-thái #1 — Glossary: Marker absent (NotAsked) / Asked, nothing matched
// ═════════════════════════════════════════════════════════════════════════════════

/// Hàng "Marker absent" — thân KHÔNG mang `{{glossary_terms}}` ⇒ KHÔNG lượt gọi Glossary nào
/// chạy, và trên DÂY `kind` phải là `"not_asked"` với CẢ HAI trường payload `None` — không
/// một cờ `injected: Some(vec![])` giả lập "0 injected" thay cho "chưa hỏi".
#[test]
fn marker_absent_states_no_glossary_query_ran_and_never_claims_zero_injected() {
    let global_dir = temp_dir("marker-absent-global");
    let work_dir = temp_dir("marker-absent-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Marker Absent", "en", "A dragon roared.");

    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dragon",
        Some("rong"),
        "",
        Category::Other,
    )
    .expect("them thuat ngu (khong duoc dung toi vi khong marker glossary trong than)");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "NoMarker",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");

    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("NoMarker"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");

    assert_eq!(wire.ledger.glossary.kind, "not_asked");
    assert!(
        wire.ledger.glossary.injected.is_none(),
        "NotAsked khong duoc mang mot Some rong"
    );
    assert!(wire.ledger.glossary.suppressed_by_pending_overlap.is_none());

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

/// Hàng "Asked, nothing matched" — thân MANG marker, câu KHÔNG chứa thuật ngữ đã chốt nào ⇒
/// `kind == "asked"` với `injected == Some(vec![])` — MỘT `Vec` RỖNG, khác hẳn `NotAsked` ở
/// ca trên (hai biến thể `enum`, không một `bool` cạnh một `Vec` rỗng).
#[test]
fn asked_but_nothing_matched_says_zero_injected_not_not_asked() {
    let global_dir = temp_dir("asked-empty-global");
    let work_dir = temp_dir("asked-empty-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Asked Empty", "en", "Nothing here.");

    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dragon",
        Some("rong"),
        "",
        Category::Other,
    )
    .expect("them thuat ngu -- khong khop cau nay, dung y");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "AskedEmpty",
        "Terms: {{glossary_terms}}\n{{source_segment}}",
    )
    .expect("tao bo prompt");

    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("AskedEmpty"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");

    assert_eq!(wire.ledger.glossary.kind, "asked");
    let injected = wire
        .ledger
        .glossary
        .injected
        .expect("Asked phai mang Some, du rong");
    assert!(
        injected.is_empty(),
        "khong thuat ngu nao khop cau nay: {injected:?}"
    );
    let suppressed = wire
        .ledger
        .glossary
        .suppressed_by_pending_overlap
        .expect("Asked phai mang Some cho ca hai truong payload");
    assert!(suppressed.is_empty());

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Ba-trạng-thái #2 — TM: marker absent (not_asked) / searched (kể cả rỗng) / searched có cặp
// ═════════════════════════════════════════════════════════════════════════════════

const TM_SENTENCE: &str = "The old dragon breathed fire at the quiet village.";
const TM_BODY: &str = "TM:\n{{tm_similar_segments}}\nSrc: {{source_segment}}";
const REFERENCE_LABEL: &str =
    "Văn phong tham khảo (bản dịch của người khác, không phải văn phong của người dùng):";

fn seed_tm(store: &Store, rows: &[(&str, &str, PairOrigin)]) {
    let rows: Vec<(String, String, PairOrigin)> = rows
        .iter()
        .map(|(a, b, o)| ((*a).to_owned(), (*b).to_owned(), *o))
        .collect();
    store
        .write(move |tx| {
            for (source, target, pair_origin) in &rows {
                insert_pair(tx, source, target, *pair_origin)?;
            }
            Ok(())
        })
        .expect("gieo tm_unit");
}

fn tm_setup(tag: &str) -> (PathBuf, PathBuf, Store, OpenWork, i64) {
    let global_dir = temp_dir(&format!("{tag}-global"));
    let work_dir = temp_dir(&format!("{tag}-work"));
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, tag, "en", TM_SENTENCE);
    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "TmProbe",
        TM_BODY,
    )
    .expect("tao bo prompt");
    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    (global_dir, work_dir, global, open, segment_id)
}

#[test]
fn a_body_without_the_tm_marker_reads_no_tm_and_reports_not_asked() {
    let global_dir = temp_dir("tm-no-marker-global");
    let work_dir = temp_dir("tm-no-marker-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "TM No Marker", "en", TM_SENTENCE);
    seed_tm(
        &open.store,
        &[(
            "The old dragon breathed fire at the quiet town.",
            "Con rong",
            PairOrigin::SelfTranslated,
        )],
    );

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "TmProbe",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");
    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &fresh_record(),
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap");

    assert_eq!(wire.ledger.tm.kind, "not_asked");
    assert!(
        wire.ledger.tm.similar_segments.is_none(),
        "not_asked khong duoc mang Some rong"
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

#[test]
fn a_body_with_the_marker_and_no_similar_pair_is_searched_empty_and_the_line_is_removed() {
    let (global_dir, work_dir, global, open, segment_id) = tm_setup("tm-none-similar");
    seed_tm(
        &open.store,
        &[(
            "Completely unrelated words here.",
            "Khong lien quan",
            PairOrigin::SelfTranslated,
        )],
    );

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &fresh_record(),
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap");

    assert_eq!(wire.ledger.tm.kind, "searched");
    assert_eq!(
        wire.ledger.tm.similar_segments.as_ref().map(Vec::len),
        Some(0)
    );
    assert_eq!(
        wire.prompt,
        format!(
            "TM:\n{TM_BLOCK_LEAD}\nSrc: \n{}",
            segment_block(TM_SENTENCE)
        )
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

#[test]
fn mixed_own_and_others_pairs_from_both_tiers_put_own_first_and_the_label_before_others_only() {
    let (global_dir, work_dir, global, open, segment_id) = tm_setup("tm-mixed");
    seed_tm(
        &open.store,
        &[
            (
                "The old dragon breathed fire at the quiet town.",
                "Own work",
                PairOrigin::SelfTranslated,
            ),
            (
                "The old dragon breathed fire at the village.",
                "Other work",
                PairOrigin::Other,
            ),
            (
                TM_SENTENCE,
                "Exact never inserted",
                PairOrigin::SelfTranslated,
            ),
        ],
    );
    seed_tm(
        &global,
        &[
            (
                "The old dragon breathed fire on the quiet village.",
                "Other global",
                PairOrigin::BilingualImport,
            ),
            (
                "Completely unrelated words here.",
                "Noise",
                PairOrigin::Other,
            ),
        ],
    );

    let record = fresh_record();
    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap");

    let pairs = wire.ledger.tm.similar_segments.as_ref().expect("searched");
    assert_eq!(pairs.len(), 3, "{pairs:?}");
    assert_eq!(pairs[0].target_text, "Own work");
    assert_eq!(
        (pairs[0].side, pairs[0].tier, pairs[0].reference),
        ("mine", "work", false)
    );
    assert!(pairs[1..].iter().all(|p| p.side == "others" && p.reference));
    assert!(pairs[1..].iter().any(|p| p.tier == "global"));
    assert!(pairs.iter().all(|p| p.percent >= 65 && p.percent <= 99));
    assert!(
        pairs
            .iter()
            .all(|p| p.target_text != "Exact never inserted")
    );

    let own_at = wire.prompt.find("Own work").expect("own line");
    let label_at = wire.prompt.find(REFERENCE_LABEL).expect("label");
    assert!(own_at < label_at, "{}", wire.prompt);
    assert_eq!(wire.prompt.matches(REFERENCE_LABEL).count(), 1);
    assert!(
        wire.prompt[label_at..].contains("Other work")
            && wire.prompt[label_at..].contains("Other global")
    );
    assert!(!wire.prompt[..label_at].contains("Other"));

    let recorded = read_last_assembled_prompt(&record).expect("ban ghi");
    assert_eq!(recorded.prompt, wire.prompt);
    assert!(
        recorded
            .ledger
            .pieces
            .iter()
            .any(|p| p.kind == PromptPieceKindWire::Tm)
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

#[test]
fn a_raised_tm_fuzzy_threshold_drops_a_pair_that_the_default_threshold_inserts() {
    let (global_dir, work_dir, global, open, segment_id) = tm_setup("tm-threshold");
    seed_tm(
        &open.store,
        &[(
            "The old dragon breathed fire at the quiet town.",
            "Mid score",
            PairOrigin::SelfTranslated,
        )],
    );

    let default_wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &fresh_record(),
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap mac dinh");
    let pairs = default_wire
        .ledger
        .tm
        .similar_segments
        .as_ref()
        .expect("searched");
    assert_eq!(pairs.len(), 1, "{pairs:?}");
    assert!(
        (65..90).contains(&pairs[0].percent),
        "ca nay can diem trong [65, 90): {}",
        pairs[0].percent
    );

    put_config(Some(&global), "app_config", "tm_fuzzy_threshold", "90").expect("ghi nguong 90");
    let raised = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &fresh_record(),
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap nguong 90");
    assert_eq!(raised.ledger.tm.kind, "searched");
    assert_eq!(
        raised.ledger.tm.similar_segments.as_ref().map(Vec::len),
        Some(0)
    );
    assert_eq!(
        raised.prompt,
        format!(
            "TM:\n{TM_BLOCK_LEAD}\nSrc: \n{}",
            segment_block(TM_SENTENCE)
        )
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

#[test]
fn a_chinese_source_work_inserts_its_similar_chinese_pair() {
    let global_dir = temp_dir("tm-zh-global");
    let work_dir = temp_dir("tm-zh-work");
    let global = open_global(&global_dir);
    let sentence = "老龙在安静的村庄里向村民喷火。";
    let open = open_work(&work_dir, "TM Zh", "zh", sentence);
    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "TmProbe",
        TM_BODY,
    )
    .expect("tao bo prompt");
    seed_tm(
        &open.store,
        &[
            (
                "老龙在安静的小镇里向村民喷火。",
                "Rong gia phun lua",
                PairOrigin::SelfTranslated,
            ),
            (
                "今天天气很好我们去公园散步吧。",
                "Khong lien quan",
                PairOrigin::SelfTranslated,
            ),
        ],
    );
    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &fresh_record(),
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap");

    let pairs = wire.ledger.tm.similar_segments.as_ref().expect("searched");
    assert_eq!(pairs.len(), 1, "{pairs:?}");
    assert_eq!(pairs[0].target_text, "Rong gia phun lua");
    assert!(
        wire.prompt
            .contains("老龙在安静的小镇里向村民喷火。 → Rong gia phun lua"),
        "{}",
        wire.prompt
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

#[test]
fn a_shared_tm_cache_reads_the_rows_once_so_a_pair_added_afterwards_is_not_seen() {
    let (global_dir, work_dir, global, open, segment_id) = tm_setup("tm-cache");
    seed_tm(
        &open.store,
        &[(
            "The old dragon breathed fire at the quiet town.",
            "First",
            PairOrigin::SelfTranslated,
        )],
    );

    let record = fresh_record();
    let mut cache = TmRowsCache::default();
    let first = assemble_and_record_prompt_with_tm(
        Some(&global),
        Some(&open),
        &record,
        Some("TmProbe"),
        segment_id,
        &mut cache,
    )
    .expect("lap rap 1");
    assert_eq!(
        first.ledger.tm.similar_segments.as_ref().map(Vec::len),
        Some(1)
    );

    seed_tm(
        &open.store,
        &[(
            "The old dragon breathed fire at the quiet hamlet.",
            "Second",
            PairOrigin::SelfTranslated,
        )],
    );

    let reused = assemble_and_record_prompt_with_tm(
        Some(&global),
        Some(&open),
        &record,
        Some("TmProbe"),
        segment_id,
        &mut cache,
    )
    .expect("lap rap 2");
    assert_eq!(
        reused.ledger.tm.similar_segments.as_ref().map(Vec::len),
        Some(1),
        "cache dung lai lan doc dau"
    );

    let fresh = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap 3");
    assert_eq!(
        fresh.ledger.tm.similar_segments.as_ref().map(Vec::len),
        Some(2)
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Ba-trạng-thái #3 — bản ghi phiên: Nothing recorded yet (None) / một bản ghi có `prompt` rỗng
// ═════════════════════════════════════════════════════════════════════════════════

/// Hàng "Nothing recorded yet" — `read_last_assembled_prompt` trên một bản ghi phiên chưa
/// từng qua `assemble_and_record_prompt` lần nào ⇒ `None`, KHÔNG một `IpcError` (I/O Matrix:
/// "this is a state, not an error").
#[test]
fn nothing_recorded_yet_this_session_is_a_state_not_an_error() {
    let record = fresh_record();
    let read_back = read_last_assembled_prompt(&record);
    assert!(
        read_back.is_none(),
        "chua lap lan nao trong phien nay phai doc thanh None"
    );
}

/// Một `LastAssembledPromptState` chưa được quản lý đọc thành `None` NHƯNG phải báo qua `report`,
/// còn một trạng thái đã quản lý mà chưa có bản ghi thì đọc `None` trong im lặng.
#[test]
fn an_unmanaged_record_state_is_reported_while_a_managed_empty_one_is_silent() {
    let mut reported = Vec::new();
    let unmanaged = read_record_or_report_unmanaged(None, |m| reported.push(m.to_owned()));
    assert!(unmanaged.is_none());
    assert_eq!(
        reported.len(),
        1,
        "trang thai chua duoc quan ly phai bao dung mot lan"
    );
    assert!(reported[0].contains("read_record"));

    let record = fresh_record();
    let mut silent = Vec::new();
    let managed = read_record_or_report_unmanaged(Some(&record), |m| silent.push(m.to_owned()));
    assert!(managed.is_none());
    assert!(
        silent.is_empty(),
        "trang thai da quan ly, chua co ban ghi, khong duoc bao gi"
    );
}

/// Hàng "Empty body" — bộ prompt hiệu lực có `body == ""` ⇒ lượt lắp ráp vẫn THÀNH CÔNG
/// (không lỗi), bản ghi là `Some` mang `prompt == ""` — PHÂN BIỆT với ca trên (`None`): một
/// bản ghi RỖNG vẫn là "đã lắp", không phải "chưa lắp lần nào".
#[test]
fn an_empty_prompt_set_body_is_recorded_as_present_not_as_nothing_recorded() {
    let global_dir = temp_dir("empty-body-global");
    let work_dir = temp_dir("empty-body-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Empty Body", "en", "A sentence that is ignored.");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "EmptySet",
        "",
    )
    .expect("tao bo prompt voi than RONG");

    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("EmptySet"),
        segment_id,
    )
    .expect("than RONG khong duoc la mot loi -- day la mot TRANG THAI, khong phai mot vi pham");

    assert_eq!(
        wire.prompt,
        segment_block("A sentence that is ignored."),
        "than bo prompt rong thi ban ghi chi con khoi SEGMENT 1"
    );
    // Cac phan khac cua ban ghi (dinh danh, ledger) van hien binh thuong -- khong bi "sup do"
    // theo `prompt` rong.
    assert_eq!(wire.segment_id, segment_id);
    assert_eq!(wire.prompt_set_name, "EmptySet");
    assert_eq!(
        wire.ledger.glossary.kind, "not_asked",
        "than rong khong mang {{glossary_terms}}"
    );
    assert!(
        wire.ledger.source_segment_missing,
        "than rong khong mang {{source_segment}}"
    );

    // Đọc lại qua `read_last_assembled_prompt` phải cho đúng CÙNG bản ghi -- `Some`, không
    // `None` -- phân biệt hẳn với ca "Nothing recorded yet" ở trên.
    let read_back = read_last_assembled_prompt(&record).expect("phai la Some -- da lap mot lan");
    assert_eq!(
        read_back.prompt,
        segment_block("A sentence that is ignored.")
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Happy path
// ═════════════════════════════════════════════════════════════════════════════════

/// Hai thuật ngữ đã chốt trong một câu; thân bộ prompt mang cả hai marker ⇒ bản ghi mang
/// prompt lắp đúng, ledger liệt HAI dòng tiêm với ĐỦ `translation`/`tier`/`start`/`end` — so
/// trên TRƯỜNG CỤ THỂ, không chỉ độ dài danh sách (root `AGENTS.md`).
#[test]
fn happy_path_records_two_confirmed_terms_with_their_translation_and_tier() {
    let global_dir = temp_dir("happy-global");
    let work_dir = temp_dir("happy-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Happy Path", "en", "A dragon guards the castle.");

    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dragon",
        Some("rong"),
        "",
        Category::Other,
    )
    .expect("them dragon");
    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "castle",
        Some("lau dai"),
        "",
        Category::Other,
    )
    .expect("them castle");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "Happy",
        "Terms: {{glossary_terms}}\nSentence: {{source_segment}}",
    )
    .expect("tao bo prompt");

    let segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    let segment_id = segments[0].id;
    let sentence = segments[0].source_text.clone();
    assert_eq!(
        sentence, "A dragon guards the castle.",
        "tien de: van ban khong bi bien dang qua pipeline nhap"
    );

    let record = fresh_record();
    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("Happy"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");

    let dragon_start = sentence
        .find("dragon")
        .expect("tien de: 'dragon' co trong cau");
    let dragon_end = dragon_start + "dragon".len();
    let castle_start = sentence
        .find("castle")
        .expect("tien de: 'castle' co trong cau");
    let castle_end = castle_start + "castle".len();

    assert_eq!(
        wire.prompt,
        format!(
            "Terms: \ndragon → rong\ncastle → lau dai\nSentence: \n{}",
            segment_block(&sentence)
        ),
        "chuoi prompt phai lap dung khoi hai cap + cau nguon, khong noi giua dong"
    );
    assert_eq!(wire.segment_id, segment_id);
    assert_eq!(wire.chapter_id, open.chapter_id.expect("open chapter"));
    assert_eq!(wire.prompt_set_name, "Happy");
    assert_eq!(wire.prompt_set_tier, PromptSetTierWire::Global);

    assert_eq!(wire.ledger.glossary.kind, "asked");
    let injected = wire.ledger.glossary.injected.expect("Asked phai mang Some");
    assert_eq!(injected.len(), 2, "{injected:?}");

    assert_eq!(injected[0].source_term, "dragon");
    assert_eq!(injected[0].translation, "rong");
    assert_eq!(injected[0].start, dragon_start);
    assert_eq!(injected[0].end, dragon_end);
    assert_eq!(injected[0].tier, GlossaryTierWire::Global);

    assert_eq!(injected[1].source_term, "castle");
    assert_eq!(injected[1].translation, "lau dai");
    assert_eq!(injected[1].start, castle_start);
    assert_eq!(injected[1].end, castle_end);
    assert_eq!(injected[1].tier, GlossaryTierWire::Global);

    let suppressed = wire
        .ledger
        .glossary
        .suppressed_by_pending_overlap
        .expect("Asked phai mang Some");
    assert!(suppressed.is_empty());

    // 🔴 finding B1 (loop 1) -- guard THẬT của AC2/AC4: nối `.text` của TOÀN BỘ `pieces` theo
    // đúng thứ tự phải cho lại `wire.prompt` TỪNG BYTE. Đây là đối chứng spec đòi ("asserted in
    // ai_prompt_contract.rs") -- không phải một lời hứa trong doc-comment.
    let concatenated: String = wire.ledger.pieces.iter().map(|p| p.text.as_str()).collect();
    assert_eq!(
        concatenated, wire.prompt,
        "noi lai `pieces` phai cho dung `prompt` TUNG BYTE -- pieces={:?}",
        wire.ledger.pieces
    );
    // Và từng mảnh đúng nhãn của nó -- một assert chỉ so tổng nối lại có thể xanh dù nhãn sai
    // (vd. mảnh Glossary bị gắn nhãn Authored nhưng văn bản vẫn đúng vị trí). So CẢ nhãn LẪN
    // văn bản, từng mảnh một.
    //
    // 🔴 SỬA loop 2, finding P7 -- câu nguồn giờ mang nhãn RIÊNG `SourceSegment`, không còn gộp
    // vào `Authored` của đoạn "\nSentence: " đứng trước nó -- hai nhãn khác nhau không gộp mảnh
    // (xem `push_piece`), nên bốn mảnh thay vì ba.
    assert_eq!(wire.ledger.pieces.len(), 4, "{:?}", wire.ledger.pieces);
    assert_eq!(wire.ledger.pieces[0].kind, PromptPieceKindWire::Authored);
    assert_eq!(wire.ledger.pieces[0].text, "Terms: ");
    assert_eq!(wire.ledger.pieces[1].kind, PromptPieceKindWire::Glossary);
    assert_eq!(
        wire.ledger.pieces[1].text,
        "\ndragon → rong\ncastle → lau dai"
    );
    assert_eq!(wire.ledger.pieces[2].kind, PromptPieceKindWire::Authored);
    assert_eq!(wire.ledger.pieces[2].text, "\nSentence: ");
    assert_eq!(
        wire.ledger.pieces[3].kind,
        PromptPieceKindWire::SourceSegment
    );
    assert_eq!(
        wire.ledger.pieces[3].text,
        format!("\n{}", segment_block(&sentence))
    );

    // Bản ghi đọc lại phải khớp CHÍNH bản ghi vừa ghi -- "screen reads the record", không lắp
    // lại.
    let read_back = read_last_assembled_prompt(&record).expect("phai co ban ghi");
    assert_eq!(read_back.prompt, wire.prompt);
    assert_eq!(read_back.ledger.pieces, wire.ledger.pieces);

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Pending overlap
// ═════════════════════════════════════════════════════════════════════════════════

/// Một thuật ngữ CHỜ CHỐT che một thuật ngữ ĐÃ CHỐT khi hai bên chồng span (Decision 4, spec
/// 4.6) — mục đã chốt phải xuất hiện ở `suppressed_by_pending_overlap`, KHÔNG ở `injected`.
/// So trên trường cụ thể (`tier`/`start`/`end`/`translation`), đúng cảnh báo `AGENTS.md` về
/// một ca chỉ kiểm "danh sách không rỗng".
#[test]
fn a_pending_term_overlapping_a_confirmed_one_is_suppressed_not_injected() {
    let global_dir = temp_dir("pending-overlap-global");
    let work_dir = temp_dir("pending-overlap-work");
    let global = open_global(&global_dir);
    let open = open_work(
        &work_dir,
        "Pending Overlap",
        "en",
        "The dog walker arrived.",
    );

    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dog",
        Some("cho"),
        "",
        Category::Other,
    )
    .expect("them dog da chot");
    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dog walker",
        None,
        "",
        Category::Other,
    )
    .expect("them dog walker cho chot");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "Overlap",
        "Terms: {{glossary_terms}}\n{{source_segment}}",
    )
    .expect("tao bo prompt");

    let segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    let segment_id = segments[0].id;
    let sentence = segments[0].source_text.clone();
    assert_eq!(sentence, "The dog walker arrived.");

    let record = fresh_record();
    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("Overlap"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");

    let dog_start = sentence.find("dog").expect("tien de: 'dog' co trong cau");
    let dog_end = dog_start + "dog".len();

    assert_eq!(wire.ledger.glossary.kind, "asked");
    let injected = wire.ledger.glossary.injected.expect("Asked phai mang Some");
    assert!(injected.is_empty(), "khong ben nao duoc chen: {injected:?}");

    let suppressed = wire
        .ledger
        .glossary
        .suppressed_by_pending_overlap
        .expect("Asked phai mang Some");
    assert_eq!(suppressed.len(), 1, "{suppressed:?}");
    assert_eq!(suppressed[0].source_term, "dog");
    assert_eq!(suppressed[0].translation, "cho");
    assert_eq!(suppressed[0].start, dog_start);
    assert_eq!(suppressed[0].end, dog_end);
    assert_eq!(suppressed[0].tier, GlossaryTierWire::Global);

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Sentence marker missing
// ═════════════════════════════════════════════════════════════════════════════════

/// Thân KHÔNG mang `{{source_segment}}` ⇒ lắp ráp vẫn THÀNH CÔNG (§Never: không hành vi từ
/// chối), và ledger phơi cờ CẢNH BÁO — không lỗi.
#[test]
fn a_body_missing_the_source_segment_marker_still_assembles_and_the_ledger_flags_it() {
    let global_dir = temp_dir("no-sentence-global");
    let work_dir = temp_dir("no-sentence-work");
    let global = open_global(&global_dir);
    let open = open_work(
        &work_dir,
        "No Sentence Marker",
        "en",
        "This sentence is never used.",
    );

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "NoSentence",
        "Static text only.",
    )
    .expect("tao bo prompt");

    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("NoSentence"),
        segment_id,
    )
    .expect("thieu {{source_segment}} khong duoc la mot loi");

    assert_eq!(
        wire.prompt,
        format!(
            "Static text only.\n{}",
            segment_block("This sentence is never used.")
        )
    );
    assert!(
        wire.ledger.source_segment_missing,
        "than khong mang {{source_segment}} phai duoc gan co"
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Unknown marker
// ═════════════════════════════════════════════════════════════════════════════════

/// Marker lạ (`{{chapter_context}}`) đứng NGUYÊN VĂN trong prompt và được liệt tên trong
/// ledger — không bị coi là lỗi, không bị xoá.
#[test]
fn an_unknown_marker_stands_verbatim_and_is_named_in_the_ledger() {
    let global_dir = temp_dir("unknown-marker-global");
    let work_dir = temp_dir("unknown-marker-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Unknown Marker", "en", "Hello world.");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "UnknownMarker",
        "{{chapter_context}} {{source_segment}}",
    )
    .expect("tao bo prompt");

    let segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    let segment_id = segments[0].id;
    let sentence = segments[0].source_text.clone();

    let record = fresh_record();
    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("UnknownMarker"),
        segment_id,
    )
    .expect("marker la khong duoc la mot loi");

    assert_eq!(
        wire.prompt,
        format!("{} \n{}", "{{chapter_context}}", segment_block(&sentence))
    );
    assert_eq!(
        wire.ledger.unknown_markers,
        vec!["{{chapter_context}}".to_owned()]
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// No set selected — hai nguyên nhân con, CÙNG một khoá
// ═════════════════════════════════════════════════════════════════════════════════

/// `prompt_set_name: None` (webview chưa chọn bộ nào) ⇒ `ai_prompt.no_set_selected`.
#[test]
fn no_prompt_set_name_sent_returns_no_set_selected() {
    let global_dir = temp_dir("no-name-sent-global");
    let work_dir = temp_dir("no-name-sent-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "No Name Sent", "en", "Anything.");
    let record = fresh_record();

    let err = assemble_and_record_prompt(Some(&global), Some(&open), &record, None, 1)
        .expect_err("None ten bo prompt phai la mot loi");

    assert_eq!(err.code(), "ai_prompt.no_set_selected");
    assert_eq!(err.message_key(), MessageKey::AiPromptNoSetSelected);

    // Khong lap rap gi ca -- ban ghi phai con RONG.
    assert!(read_last_assembled_prompt(&record).is_none());

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

/// Một tên gửi lên nhưng KHÔNG khớp bộ nào đã phân giải ⇒ CÙNG khoá `ai_prompt.no_set_selected`
/// (Phase 2's judgment call: một sự thật, một khoá) — dựng với `open: None` để chứng minh
/// đây thực sự là ca "không có bộ hiệu lực", không phải một ca "chưa mở Tác phẩm" trá hình
/// (thứ tự kiểm của `assemble_and_record_prompt`: bộ prompt hiệu lực TRƯỚC).
#[test]
fn an_unresolvable_prompt_set_name_also_returns_no_set_selected() {
    let global_dir = temp_dir("unresolvable-name-global");
    let global = open_global(&global_dir);
    let record = fresh_record();

    let err = assemble_and_record_prompt(Some(&global), None, &record, Some("khong-ton-tai"), 1)
        .expect_err("mot ten khong khop bo nao phai la mot loi");

    assert_eq!(err.code(), "ai_prompt.no_set_selected");
    assert_eq!(err.message_key(), MessageKey::AiPromptNoSetSelected);

    drop(global);
    cleanup(&global_dir);
}

#[test]
fn a_proofread_set_is_invisible_to_translation_assembly_even_under_its_exact_name() {
    let global_dir = temp_dir("proofread-invisible-global");
    let work_dir = temp_dir("proofread-invisible-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Proofread Invisible", "en", "A dragon roared.");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Proofread,
        "OnlyProofread",
        "{{source_segment}}",
    )
    .expect("tao bo proofread");
    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    let err = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("OnlyProofread"),
        segment_id,
    )
    .expect_err("bo proofread khong duoc lap thanh prompt dich");
    assert_eq!(err.code(), "ai_prompt.no_set_selected");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "OnlyProofread",
        "{{source_segment}} dich",
    )
    .expect("tao bo translate cung ten");
    assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("OnlyProofread"),
        segment_id,
    )
    .expect("co bo translate cung ten thi lap duoc");

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// No Work open / segment không có trong Chương — HAI KHOÁ RIÊNG (I/O Matrix: "the two causes
// are distinct keys")
// ═════════════════════════════════════════════════════════════════════════════════

/// `open: None`, dù bộ prompt hiệu lực đã có ⇒ `work.none_open` (tái dùng
/// `MessageKey::WorkNoneOpen`, không một khoá riêng cho story này).
#[test]
fn no_open_work_returns_work_none_open() {
    let global_dir = temp_dir("no-work-global");
    let global = open_global(&global_dir);
    // Tao bo prompt tren mot OpenWork TAM chi de resolve duoc ten -- roi bo qua no khi goi
    // ham thuc su voi `open: None`.
    let scratch_dir = temp_dir("no-work-scratch");
    let scratch = open_work(&scratch_dir, "Scratch", "en", "x");
    prompt_set_create(
        Some(&global),
        Some(&scratch),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "ValidSet",
        "{{source_segment}}",
    )
    .expect("tao bo prompt Global (khong phu thuoc OpenWork nao)");
    drop(scratch);
    cleanup(&scratch_dir);

    let record = fresh_record();
    let err = assemble_and_record_prompt(Some(&global), None, &record, Some("ValidSet"), 1)
        .expect_err("khong Tac pham nao dang mo phai la mot loi");

    assert_eq!(err.code(), "work.none_open");
    assert_eq!(err.message_key(), MessageKey::WorkNoneOpen);

    drop(global);
    cleanup(&global_dir);
}

/// Tác phẩm ĐANG MỞ, Chương ĐỌC ĐƯỢC, nhưng `segment_id` không thuộc Chương đó ⇒
/// `ai_prompt.segment_not_in_chapter`, mang `segment_id`/`chapter_id` trong `params` — khoá
/// RIÊNG, khác hẳn `work.none_open`.
#[test]
fn a_segment_id_absent_from_the_open_chapter_returns_its_own_key() {
    let global_dir = temp_dir("bad-segment-global");
    let work_dir = temp_dir("bad-segment-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Bad Segment", "en", "Only one real sentence.");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "ValidSet",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");

    let real_segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    let bogus_id = real_segments.iter().map(|s| s.id).max().unwrap_or(0) + 999_000;

    let record = fresh_record();
    let err = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("ValidSet"),
        bogus_id,
    )
    .expect_err("mot id la trong Chuong phai la mot loi");

    assert_eq!(err.code(), "ai_prompt.segment_not_in_chapter");
    assert_eq!(err.message_key(), MessageKey::AiPromptSegmentNotInChapter);
    assert_eq!(
        err.params().get("segment_id").map(String::as_str),
        Some(bogus_id.to_string().as_str())
    );
    assert_eq!(
        err.params().get("chapter_id").map(String::as_str),
        Some(open.chapter_id.expect("open chapter").to_string().as_str())
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

/// Đối chứng trực tiếp cho "the two causes are distinct keys" — cả hai lỗi trên, đối chiếu
/// TRỰC TIẾP với NHAU trong một ca duy nhất: một cổng nào đó lỡ ánh xạ cả hai về CÙNG một
/// `code()`/`message_key()` sẽ bị bắt ngay đây, không chỉ ở hai ca riêng lẻ phía trên.
#[test]
fn no_work_open_and_segment_not_in_chapter_are_two_distinct_keys() {
    let global_dir = temp_dir("distinct-keys-global");
    let work_dir = temp_dir("distinct-keys-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Distinct Keys", "en", "Only one real sentence.");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "ValidSet",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");

    let record_a = fresh_record();
    let no_work_err =
        assemble_and_record_prompt(Some(&global), None, &record_a, Some("ValidSet"), 1)
            .expect_err("khong Tac pham dang mo phai la mot loi");

    let real_segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    let bogus_id = real_segments.iter().map(|s| s.id).max().unwrap_or(0) + 999_000;
    let record_b = fresh_record();
    let bad_segment_err = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record_b,
        Some("ValidSet"),
        bogus_id,
    )
    .expect_err("mot id la phai la mot loi");

    assert_ne!(
        no_work_err.code(),
        bad_segment_err.code(),
        "hai nguyen nhan khac han nhau khong duoc chia se mot ma"
    );
    assert_ne!(
        no_work_err.message_key(),
        bad_segment_err.message_key(),
        "hai nguyen nhan khac han nhau khong duoc chia se mot message_key"
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// Stale record — danh tính của bản ghi (thứ màn hình dùng để phát hiện "cũ")
// ═════════════════════════════════════════════════════════════════════════════════

/// Bản ghi mang ĐÚNG `segment_id` của lượt lắp vừa xảy ra, và lượt lắp SAU (một câu khác)
/// ghi ĐÈ bằng danh tính MỚI — đây là dữ kiện wire mà `aiPromptRecordIsStale` (frontend, hàm
/// thuần) đọc để so sánh với câu đang có tiêu điểm; I/O Matrix "Stale record" chính là hệ quả
/// màn hình của dữ kiện này.
#[test]
fn the_record_carries_the_segment_identity_it_was_built_from() {
    let global_dir = temp_dir("identity-global");
    let work_dir = temp_dir("identity-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Identity", "zh", "Cau mot。Cau hai。");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "IdentitySet",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");

    let segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    assert_eq!(
        segments.len(),
        2,
        "tien de: hai cau phai cho ra hai segment rieng biet: {segments:?}"
    );
    let (id_a, id_b) = (segments[0].id, segments[1].id);
    assert_ne!(id_a, id_b, "hai segment phai mang hai id khac nhau");

    let record = fresh_record();

    let wire_a = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("IdentitySet"),
        id_a,
    )
    .expect("lap rap cau A khong duoc loi");
    assert_eq!(wire_a.segment_id, id_a);
    assert_eq!(
        read_last_assembled_prompt(&record)
            .expect("phai co ban ghi")
            .segment_id,
        id_a,
        "doc lai ngay sau lap A phai mang dung danh tinh A"
    );

    let wire_b = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("IdentitySet"),
        id_b,
    )
    .expect("lap rap cau B khong duoc loi");
    assert_eq!(wire_b.segment_id, id_b);
    assert_eq!(
        read_last_assembled_prompt(&record)
            .expect("phai co ban ghi")
            .segment_id,
        id_b,
        "lap B phai DE len ban ghi cua A -- ban ghi PHIEN chi giu MOT ban gan nhat"
    );
    assert_ne!(
        wire_a.segment_id, wire_b.segment_id,
        "hai lan lap lien tiep tren hai cau khac nhau phai cho hai danh tinh khac nhau -- day \
         la dieu kien man hinh CAN de phat hien mot ban ghi CU (Stale record)"
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// SỬA 2026-09-18 (lượt rà soát build) — `clear_last_assembled_prompt_on_work_close`, chỗ nối
// KHÔNG có ca nào canh trước bản sửa (Blind Hunter bắt được: `lib.rs::close_open_work` viết
// tay ba dòng, KHÔNG `pub`, không cách nào một `tests/*.rs` gọi tới; sửa bằng cách trích ra
// một `pub fn` riêng, đúng khuôn `clear_pending_prompt_import_work_tier`/
// `clear_pending_import_for_tier` — ca dưới đây là ca đơn vị TRỰC TIẾP của hàm đó, cùng
// khuôn `glossary_import_dialog_contract.rs` đã áp cho hai hàm láng giềng).
// ═════════════════════════════════════════════════════════════════════════════════

/// Một bản ghi ĐÃ CÓ trong phiên (segment/chapter identity thật của Tác phẩm A) ⇒ sau khi
/// gọi hàm xoá (đúng thời điểm `close_open_work` gọi nó khi Tác phẩm đang mở ĐÓNG), bản ghi
/// phải về `None` — đúng lý do doc-comment ghi: id của Tác phẩm A không còn nghĩa gì cho một
/// Tác phẩm B mở sau, có thể trùng số ngẫu nhiên.
#[test]
fn the_record_is_cleared_when_the_open_work_closes() {
    let global_dir = temp_dir("clear-on-close-global");
    let work_dir = temp_dir("clear-on-close-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Clear On Close", "en", "A sentence to clear.");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "ClearSet",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");

    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("ClearSet"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");
    assert!(
        read_last_assembled_prompt(&record).is_some(),
        "tien de: phai co ban ghi truoc khi goi ham xoa"
    );

    clear_last_assembled_prompt_on_work_close(&record);

    assert!(
        read_last_assembled_prompt(&record).is_none(),
        "sau khi dong Tac pham, ban ghi phai ve None -- id cua Tac pham vua dong khong con \
         nghia gi cho mot Tac pham khac co the mo sau, trung so ngau nhien"
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

/// Chưa từng lắp lần nào ⇒ gọi hàm xoá vẫn an toàn, không panic, và đọc lại vẫn `None` —
/// đúng lớp ca biên mà chính hàm này (một `Mutex<Option<T>>` trần) đã phải xử lý cho MỌI
/// lượt gọi, không riêng lượt có bản ghi.
#[test]
fn clearing_an_already_empty_record_on_work_close_is_a_no_op() {
    let record: LastAssembledPromptState = fresh_record();
    assert!(
        read_last_assembled_prompt(&record).is_none(),
        "tien de: chua lap lan nao"
    );

    clear_last_assembled_prompt_on_work_close(&record);

    assert!(
        read_last_assembled_prompt(&record).is_none(),
        "van phai la None, khong panic"
    );
}

// ═════════════════════════════════════════════════════════════════════════════════
// Story 4.7 loop 2, task 6-3 (finding P3) — không một ca nào trong toàn kho pin hình dạng
// serde THẬT của một wire kiểu 4.7 trước bản này. `#[serde(rename_all = "snake_case")]` bị
// gỡ khỏi `PromptPieceKindWire`/`GlossaryInjectionStatusWire`'s tag/`TmInjectionStatusWire`'s
// tag thì mọi ca ở trên vẫn xanh (chúng so trên GIÁ TRỊ RUST đã giải mã, `PromptPieceKindWire::
// Authored`, không so trên CHUỖI JSON THẬT) — đúng khuyết tật `ipc_contract.rs`'s doc-comment
// đầu tệp cảnh báo ("so trên serde_json::to_value(…), không có tầng biến đổi nào chen giữa").
// ═════════════════════════════════════════════════════════════════════════════════

/// Wire THẬT trả về từ [`assemble_and_record_prompt`] (không dựng tay) — pin đúng ba nhãn
/// `pieces` mà đường gọi thật này SẢN XUẤT ĐƯỢC (`"authored"`/`"glossary"`/`"source_segment"`),
/// cộng TÊN TRƯỜNG của mọi tầng trên dây, dưới dạng CHUỖI JSON thật -- không phải Rust-side
/// `PartialEq` trên `enum`/`struct` đã giải mã.
#[test]
fn the_wire_returned_by_assemble_and_record_prompt_serializes_with_the_exact_tag_strings_and_field_names()
 {
    let global_dir = temp_dir("serde-pin-global");
    let work_dir = temp_dir("serde-pin-work");
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, "Serde Pin", "en", "A dragon guards the castle.");

    add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dragon",
        Some("rong"),
        "",
        Category::Other,
    )
    .expect("them dragon");

    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "SerdePin",
        "Terms: {{glossary_terms}}\nSentence: {{source_segment}}",
    )
    .expect("tao bo prompt");

    let segments = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments;
    let segment_id = segments[0].id;

    let record = fresh_record();
    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("SerdePin"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");

    let json = serde_json::to_value(&wire).expect("AssembledPromptWire phai serialize duoc");

    let top_keys: std::collections::BTreeSet<&str> = json
        .as_object()
        .expect("wire la mot object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        top_keys,
        std::collections::BTreeSet::from([
            "prompt",
            "system",
            "segment_id",
            "chapter_id",
            "prompt_set_name",
            "prompt_set_tier",
            "ledger",
            // THEM Story 4.8, Phase 2 -- su that DA GUI, ca hai `None` o day vi luot goi nay la
            // mot lot LAP RAP, khong phai mot lot GUI (Quyet dinh 2, spec 4.8; xem doc-comment
            // `AssembledPromptRecord::sent_at`/`sent_model`).
            "sent_at",
            "sent_model",
            "sent_usage",
            "call",
        ]),
        "TEN TRUONG cap AssembledPromptWire tren day that -- mot truong bi doi ten/them/bot \
         khong duoc mot ca nao khac trong tep nay bat, vi tat ca so tren gia tri Rust da giai ma"
    );
    assert_eq!(
        json["system"],
        serde_json::json!(system_with_variant_format(Some(
            auratranslate_lib::core::aiconfig::DEFAULT_SYSTEM_PROMPT
        )))
    );
    assert_eq!(json["sent_at"], serde_json::json!(null));
    assert_eq!(json["sent_model"], serde_json::json!(null));
    assert_eq!(json["sent_usage"], serde_json::json!(null));
    assert_eq!(json["call"], serde_json::json!(null));
    assert_eq!(json["prompt_set_tier"], serde_json::json!("global"));

    let ledger = &json["ledger"];
    let ledger_keys: std::collections::BTreeSet<&str> = ledger
        .as_object()
        .expect("ledger la mot object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        ledger_keys,
        std::collections::BTreeSet::from([
            "glossary",
            "tm",
            "unknown_markers",
            "source_segment_missing",
            "pieces",
        ]),
    );

    assert_eq!(ledger["glossary"]["kind"], serde_json::json!("asked"));
    let injected = ledger["glossary"]["injected"]
        .as_array()
        .expect("injected la mang");
    assert_eq!(injected.len(), 1);
    let injected_keys: std::collections::BTreeSet<&str> = injected[0]
        .as_object()
        .expect("phan tu injected la mot object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        injected_keys,
        std::collections::BTreeSet::from(["source_term", "translation", "start", "end", "tier"]),
    );
    assert_eq!(injected[0]["source_term"], serde_json::json!("dragon"));
    assert_eq!(
        injected[0]["tier"],
        serde_json::json!("global"),
        "GlossaryTierWire::Global phai la chuoi \"global\", khong \"Global\""
    );

    // Than khong mang `{{tm_similar_segments}}` -- pin TAG `not_asked` o tang JSON.
    assert_eq!(
        ledger["tm"],
        serde_json::json!({ "kind": "not_asked", "similar_segments": null, "omitted_count": null, "hidden_count": null })
    );

    // `pieces` -- ĐÚNG BA nhãn đường gọi này sản xuất được, dưới dạng CHUỖI JSON snake_case.
    let pieces = ledger["pieces"].as_array().expect("pieces la mot mang");
    let kinds: Vec<&str> = pieces
        .iter()
        .map(|p| p["kind"].as_str().expect("kind la chuoi"))
        .collect();
    assert_eq!(
        kinds,
        vec!["authored", "glossary", "authored", "source_segment"],
        "neu #[serde(rename_all = \"snake_case\")] bi go khoi PromptPieceKindWire, cac chuoi nay \
         tro thanh \"Authored\"/\"Glossary\"/\"SourceSegment\" -- webview's isPromptPieceKindWire \
         se tu choi TOAN BO ban ghi, xem finding P3"
    );
    let piece_keys: std::collections::BTreeSet<&str> = pieces[0]
        .as_object()
        .expect("mot piece la mot object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        piece_keys,
        std::collections::BTreeSet::from(["kind", "text"])
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

/// [`PromptPieceKindWire::Tm`] -- KHÔNG một lệnh gọi thật nào trong story này sản xuất được một
/// mảnh mang nhãn này (xem `ai_rag_contract.rs`'s
/// `pieces_tag_the_source_sentence_with_its_own_kind_separate_from_authored_and_tm_never_produces_a_piece`),
/// nhưng kiểu WIRE vẫn phải serialize đúng chuỗi `"tm"` -- Epic 7 sẽ là caller thật đầu tiên, và
/// khi đó tệp này phải đã pin đúng hình dạng trước khi có dữ liệu thật để pin nó.
#[test]
fn prompt_piece_kind_wire_tm_variant_serializes_to_the_literal_string_tm() {
    let piece = PromptPieceWire {
        kind: PromptPieceKindWire::Tm,
        text: "khong toi tu prompt that".to_owned(),
    };
    let json = serde_json::to_value(&piece).expect("PromptPieceWire phai serialize duoc");
    assert_eq!(
        json,
        serde_json::json!({ "kind": "tm", "text": "khong toi tu prompt that" })
    );
}

#[test]
fn the_wire_carries_matched_pending_entries_with_the_entry_id_and_null_when_glossary_was_not_asked()
{
    let global_dir = temp_dir("pending-wire-global");
    let work_dir = temp_dir("pending-wire-work");
    let global = open_global(&global_dir);
    let open = open_work(
        &work_dir,
        "Pending Wire",
        "en",
        "A dragon guards the castle.",
    );
    let entry_id = add_manual_term(
        &global,
        None,
        GlossaryTier::Global,
        "dragon",
        None,
        "",
        Category::Other,
    )
    .expect("them muc cho chot");
    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "WithTerms",
        "Terms: {{glossary_terms}}\n{{source_segment}}",
    )
    .expect("tao bo prompt co thuat ngu");
    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "Plain",
        "{{source_segment}}",
    )
    .expect("tao bo prompt tron");
    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();

    let asked = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("WithTerms"),
        segment_id,
    )
    .expect("lap rap");
    let json = serde_json::to_value(&asked).expect("serialize");
    assert_eq!(
        json["ledger"]["glossary"]["pending_matched"],
        serde_json::json!([{
            "id": entry_id,
            "source_term": "dragon",
            "start": 2,
            "end": 8,
            "tier": "global"
        }])
    );
    assert_eq!(
        json["ledger"]["glossary"]["injected"],
        serde_json::json!([])
    );

    let not_asked = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("Plain"),
        segment_id,
    )
    .expect("lap rap tron");
    let json = serde_json::to_value(&not_asked).expect("serialize");
    assert_eq!(
        json["ledger"]["glossary"]["kind"],
        serde_json::json!("not_asked")
    );
    assert_eq!(
        json["ledger"]["glossary"]["pending_matched"],
        serde_json::json!(null),
        "chua hoi Glossary thi pending_matched la null, khong phai mang rong"
    );

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

#[test]
fn the_wire_reports_how_many_matching_tm_pairs_the_cap_cut_and_zero_is_not_null() {
    let (global_dir, work_dir, global, open, segment_id) = tm_setup("omitted-wire");
    let record = fresh_record();

    let none = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap");
    let json = serde_json::to_value(&none).expect("serialize");
    assert_eq!(json["ledger"]["tm"]["kind"], serde_json::json!("searched"));
    assert_eq!(
        json["ledger"]["tm"]["omitted_count"],
        serde_json::json!(0),
        "da tim ma khong cap nao bi cat la 0, khong phai null"
    );

    let variants = [
        "The old dragon breathed fire at the quiet town.",
        "The old dragon breathed fire at the quiet hamlet.",
        "The old dragon breathed fire at the quiet city.",
        "The old dragon breathed fire at the quiet harbor.",
        "The old dragon breathed fire at the quiet valley.",
    ];
    let distinct_targets: Vec<(String, String)> = variants
        .iter()
        .enumerate()
        .map(|(i, s)| ((*s).to_owned(), format!("ban dich {i}")))
        .collect();
    let refs: Vec<(&str, &str, PairOrigin)> = distinct_targets
        .iter()
        .map(|(a, b)| (a.as_str(), b.as_str(), PairOrigin::SelfTranslated))
        .collect();
    seed_tm(&open.store, &refs);

    let capped = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("TmProbe"),
        segment_id,
    )
    .expect("lap rap");
    let injected = capped
        .ledger
        .tm
        .similar_segments
        .as_ref()
        .map_or(0, Vec::len);
    let json = serde_json::to_value(&capped).expect("serialize");
    assert_eq!(injected, 3, "tran 3 cap");
    assert_eq!(json["ledger"]["tm"]["omitted_count"], serde_json::json!(2));

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}

// ═════════════════════════════════════════════════════════════════════════════════
// System prompt: tier resolution recorded with the assembled prompt
// ═════════════════════════════════════════════════════════════════════════════════

fn recorded_system_after_assembling(
    tag: &str,
    configure: impl FnOnce(&Store, &OpenWork),
) -> Option<String> {
    let global_dir = temp_dir(&format!("{tag}-global"));
    let work_dir = temp_dir(&format!("{tag}-work"));
    let global = open_global(&global_dir);
    let open = open_work(&work_dir, tag, "en", "A dragon guards the castle.");
    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "Plain",
        "Dich: {{source_segment}}",
    )
    .expect("tao bo prompt");
    configure(&global, &open);
    let segment_id = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments[0]
        .id;
    let record = fresh_record();
    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &record,
        Some("Plain"),
        segment_id,
    )
    .expect("lap rap khong duoc loi");
    drop(open);
    drop(global);
    cleanup(&global_dir);
    cleanup(&work_dir);
    wire.system
}

#[test]
fn the_record_carries_the_app_default_system_prompt_when_no_tier_has_a_row() {
    let system = recorded_system_after_assembling("sys-default", |_, _| {});
    assert_eq!(
        system.as_deref(),
        Some(
            system_with_variant_format(Some(
                auratranslate_lib::core::aiconfig::DEFAULT_SYSTEM_PROMPT
            ))
            .as_str()
        )
    );
}

#[test]
fn a_global_system_prompt_is_recorded_verbatim_including_newlines_and_edge_spaces() {
    use auratranslate_lib::core::aiconfig::{AiConfigField, write_field};
    let typed = "  Dong 1\n\n  Dong 2 \n";
    let system = recorded_system_after_assembling("sys-global", |global, _| {
        write_field(global, AiConfigField::SystemPrompt, typed).expect("ghi");
    });
    assert_eq!(
        system.as_deref(),
        Some(system_with_variant_format(Some(typed)).as_str())
    );
}

#[test]
fn a_work_system_prompt_overrides_global_and_clearing_it_falls_back_to_global() {
    use auratranslate_lib::core::aiconfig::{AiConfigField, clear_field, write_field};
    let overridden = recorded_system_after_assembling("sys-work", |global, open| {
        write_field(global, AiConfigField::SystemPrompt, "A").expect("ghi global");
        write_field(&open.store, AiConfigField::SystemPrompt, "B").expect("ghi work");
    });
    assert_eq!(
        overridden.as_deref(),
        Some(system_with_variant_format(Some("B")).as_str())
    );

    let inherited = recorded_system_after_assembling("sys-work-clear", |global, open| {
        write_field(global, AiConfigField::SystemPrompt, "A").expect("ghi global");
        write_field(&open.store, AiConfigField::SystemPrompt, "B").expect("ghi work");
        clear_field(&open.store, AiConfigField::SystemPrompt).expect("xoa work");
    });
    assert_eq!(
        inherited.as_deref(),
        Some(system_with_variant_format(Some("A")).as_str())
    );
}

#[test]
fn a_blank_system_prompt_row_turns_it_off_only_at_the_tier_that_saved_it() {
    use auratranslate_lib::core::aiconfig::{AiConfigField, write_field};
    let off_global = recorded_system_after_assembling("sys-off-global", |global, _| {
        write_field(global, AiConfigField::SystemPrompt, "").expect("ghi rong");
    });
    let only_format = system_with_variant_format(None);
    assert_eq!(
        off_global.as_deref(),
        Some(only_format.as_str()),
        "o rong chi con phan dan dinh dang khoi, khong co message system rong"
    );

    let off_blank = recorded_system_after_assembling("sys-off-blank", |global, _| {
        write_field(global, AiConfigField::SystemPrompt, "  \n ").expect("ghi toan khoang trang");
    });
    assert_eq!(
        off_blank.as_deref(),
        Some(only_format.as_str()),
        "toan khoang trang cung la tat"
    );

    let off_in_work = recorded_system_after_assembling("sys-off-work", |global, open| {
        write_field(global, AiConfigField::SystemPrompt, "A").expect("ghi global");
        write_field(&open.store, AiConfigField::SystemPrompt, "").expect("ghi rong work");
    });
    assert_eq!(off_in_work.as_deref(), Some(only_format.as_str()));

    let other_work = recorded_system_after_assembling("sys-off-other", |global, _| {
        write_field(global, AiConfigField::SystemPrompt, "A").expect("ghi global");
    });
    assert_eq!(
        other_work.as_deref(),
        Some(system_with_variant_format(Some("A")).as_str())
    );
}

#[test]
fn previewing_an_omitted_segment_still_records_its_sentence_alone() {
    let global_dir = temp_dir("omitted-preview-global");
    let work_dir = temp_dir("omitted-preview-work");
    let global = open_global(&global_dir);
    let open = open_work(
        &work_dir,
        "Omitted Preview",
        "en",
        "First one.\nOmitted one.\nThird.",
    );
    prompt_set_create(
        Some(&global),
        Some(&open),
        PromptSetTier::Global,
        PromptSetKind::Translate,
        "Plain",
        "{{source_segment}}",
    )
    .expect("tao bo prompt");
    let ids: Vec<i64> = read_open_chapter_segments(Some(&open))
        .expect("nap chuong")
        .segments
        .iter()
        .map(|s| s.id)
        .collect();
    set_segment_omitted(Some(&open), ids[1], true).expect("omit");

    let wire = assemble_and_record_prompt(
        Some(&global),
        Some(&open),
        &fresh_record(),
        Some("Plain"),
        ids[1],
    )
    .expect("lap rap");

    assert_eq!(wire.prompt, segment_block("Omitted one."));

    drop(open);
    drop(global);
    cleanup(&work_dir);
    cleanup(&global_dir);
}
