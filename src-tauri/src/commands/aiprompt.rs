//! Bề mặt IPC của prompt inspector — Story 4.7 (FR71, AD-14, Decision 1/2 của spec).
//!
//! Cùng khuôn `commands::promptset`/`commands::aiconfig`: hàm thuần nhận `Option<&Store>`
//! (tầng Global) **cộng** `Option<&OpenWork>` (tầng Tác phẩm) trước, `#[tauri::command]` chỉ
//! là vỏ mỏng trong [`wire`]. Hai lệnh, đúng Decision 2 (spec 4.7): [`assemble_and_record_prompt`]
//! LẮP RÁP một prompt từ Chương đang mở rồi GHI lại bản ghi DUY NHẤT của phiên;
//! [`read_last_assembled_prompt`] chỉ ĐỌC bản ghi đó — mở màn hình soi prompt KHÔNG BAO GIỜ
//! lắp lại.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! 🔴 TỆP NÀY LÀ MỘT TRONG HAI SEAM ĐƯỢC DECISION 1 (spec 4.7) MIỄN TRỪ KHỎI AD-13
//! ─────────────────────────────────────────────────────────────────────────────
//! `tests/ai_boundary.rs` là nơi DUY NHẤT ngoài `core/ai/**` được phép gõ
//! `crate::core::ai::…`/`super::ai` trần — nhưng KHÔNG còn bằng cách miễn trừ TRỌN VẸN cả
//! tệp nữa (SỬA finding V4, loop 1): miễn trừ giờ THEO ĐÚNG DÒNG mang tiền tố
//! `crate::core::ai::rag::` (`line_is_the_approved_ai_prompt_import_in_command_file`), và một
//! cổng RIÊNG (`commands_aiprompt_rs_names_nothing_beyond_the_allowed_ai_rag_surface`) kiểm
//! TÊN đứng sau tiền tố đó khớp đúng chín tên trong `ALLOWED_AI_RAG_NAMES_IN_COMMAND_SEAM` —
//! không hơn. Hai cổng đó không phải một tấm thẻ tự do:
//! Decision 1 đòi kiểm soát ①(đối chứng dương, Phase 1) rằng gỡ `core/ai/` cộng đúng seam này
//! vẫn để phần còn lại của cây biên dịch, và ②(bản thân module này) không gọi bất kỳ thứ gì
//! khác của `core::ai` ngoài đúng hai hàm AD-14 đã đóng băng ở `core/ai/rag.rs` (Story 4.6)
//! cộng bảy kiểu mirror-type phải đặt tên để viết `From<…>`.
//! KHÔNG lắp ráp thêm, KHÔNG thay thế biến, KHÔNG quét marker lần hai — mọi quy tắc đó đã
//! sống ở `core::ai::rag`/`core::promptset::vars`, tệp này chỉ GỌI XUỐNG rồi ánh xạ ra dây.
//!
//! ⚠️ Mọi chuỗi trong tệp này viết KHÔNG DẤU — `scripts/check-i18n.mjs` Kiểm A quét
//! `src-tauri/**/*.rs`.

use crate::commands::aitranslate::AiTranslateUsageWire;
use crate::commands::project::OpenWork;
use crate::commands::promptset::PromptSetTierWire;
use crate::core::ai::batch::{
    CallEntry, PlanScope, PlanSegment, plan_calls, system_with_variant_format,
};
use crate::core::ai::rag::{
    CallPromptEntry, GlossaryInjectionStatus, InjectedGlossaryTerm, InjectedTmPair,
    InjectionLedger, PendingGlossaryTerm, PromptPiece, PromptPieceKind, SuppressedGlossaryTerm,
    TmInjectionStatus, TmRows, assemble_call_prompt, assemble_context_reference_prompt,
    assemble_quick_batch_prompt, gather_glossary_context, gather_glossary_context_from_snapshot,
    gather_tm_context, load_glossary_snapshot, load_tm_rows,
};
use crate::core::glossary::{GlossarySnapshot, GlossaryTier};
use crate::core::i18n::{IpcError, MessageKey};
use crate::core::promptset::{PromptSetKind, PromptSetTier, resolve_two_tiers};
use crate::core::scope::ScopeResolver;
use crate::core::store::{Store, StoreError, StoreKind};
use crate::core::tm::{PairSide, TmTier};

/// The fixed prompt for the Glossary context reference call; records nothing.
pub fn context_reference_prompt(sentence: &str) -> String {
    assemble_context_reference_prompt(sentence)
}

/// The fixed prompt for one batch of page blocks; records nothing.
pub fn quick_batch_prompt(sources: &[&str]) -> String {
    assemble_quick_batch_prompt(sources)
}

/// Kho `global.db` vắng mặt ⇒ lỗi *mở kho* — cùng khuôn `commands::promptset::store_is_missing`.
fn store_is_missing() -> IpcError {
    StoreError::OpenFailed {
        store: StoreKind::Global,
        detail: "the global store was never managed; see lib.rs::open_global_store".to_owned(),
    }
    .into()
}

/// Không có bộ prompt hiệu lực nào cho tên được gửi lên — hoặc vì webview không gửi tên nào
/// (chưa chọn bộ nào), hoặc vì tên gửi lên không khớp bộ nào đã phân giải (I/O Matrix "No set
/// selected — No effective prompt set"). Cùng một sự thật cho cả hai nguyên nhân, nên cùng
/// MỘT khoá — hai khoá cho cùng câu là hai chuỗi phải giữ khớp nhau bằng kỷ luật.
fn no_set_selected() -> IpcError {
    IpcError::new(
        "ai_prompt.no_set_selected",
        MessageKey::AiPromptNoSetSelected,
        std::collections::BTreeMap::new(),
        false,
    )
}

/// `segment_id` không có trong Chương đang mở — I/O Matrix "No Work, or an id the chapter
/// does not hold": ca RIÊNG của id lạ, KHÔNG mượn `WorkNoneOpen` (ca "chưa mở Tác phẩm nào"
/// đã có, tái dùng qua `crate::commands::chapter::no_work_open` — xem chỗ gọi ở
/// [`assemble_and_record_prompt`]) vì đây là một sự thật khác hẳn: Tác phẩm ĐANG MỞ, Chương
/// ĐỌC ĐƯỢC, chỉ riêng `segment_id` này không thuộc nó.
///
/// `pub(crate)` từ Story 4.8, Phase 2 — `commands::aitranslate::prepare_translate_call` tái
/// dùng ĐÚNG hàm này cho cùng sự thật, thay vì gõ một khoá thứ hai cho cùng câu.
pub(crate) fn segment_not_in_chapter(segment_id: i64, chapter_id: i64) -> IpcError {
    let mut params = std::collections::BTreeMap::new();
    params.insert("segment_id".to_owned(), segment_id.to_string());
    params.insert("chapter_id".to_owned(), chapter_id.to_string());
    IpcError::new(
        "ai_prompt.segment_not_in_chapter",
        MessageKey::AiPromptSegmentNotInChapter,
        params,
        false,
    )
}

// ═════════════════════════════════════════════════════════════════════════════════
// Nhãn tầng Glossary trên dây — `core::glossary::GlossaryTier` chỉ mang `Deserialize`
// (tham số lệnh `glossary.add_term`/`update_term` giải mã trực tiếp từ đó), KHÔNG
// `Serialize`. Cùng khuôn mirror-type `PromptSetTierWire`/`AiConfigTierWire`: một twin
// `serde::Serialize`, chuyển bằng `match` tường minh, KHÔNG `#[serde(rename_all)]` trên
// STRUCT nào cả (đây là enum thuần giá trị, không có trường).
// ═════════════════════════════════════════════════════════════════════════════════

#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "snake_case")]
pub enum GlossaryTierWire {
    Global,
    Work,
}

impl From<GlossaryTier> for GlossaryTierWire {
    fn from(t: GlossaryTier) -> Self {
        match t {
            GlossaryTier::Global => GlossaryTierWire::Global,
            GlossaryTier::Work => GlossaryTierWire::Work,
        }
    }
}

/// Hình dạng OUTPUT của [`InjectedGlossaryTerm`] — mang lại ĐỦ NĂM trường, kể cả `start`/`end`/
/// `tier` (§Always spec 4.7: "the ledger already carries `tier`, `start` and `end` … the
/// screen must not drop them again" — đây chính là chỗ một bản trước có thể đánh rơi chúng).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct InjectedGlossaryTermWire {
    pub source_term: String,
    pub translation: String,
    pub start: usize,
    pub end: usize,
    pub tier: GlossaryTierWire,
}

impl From<InjectedGlossaryTerm> for InjectedGlossaryTermWire {
    fn from(t: InjectedGlossaryTerm) -> Self {
        Self {
            source_term: t.source_term,
            translation: t.translation,
            start: t.start,
            end: t.end,
            tier: t.tier.into(),
        }
    }
}

/// Hình dạng OUTPUT của [`SuppressedGlossaryTerm`] — cùng năm trường, cùng lý do.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct SuppressedGlossaryTermWire {
    pub source_term: String,
    pub translation: String,
    pub start: usize,
    pub end: usize,
    pub tier: GlossaryTierWire,
}

impl From<SuppressedGlossaryTerm> for SuppressedGlossaryTermWire {
    fn from(t: SuppressedGlossaryTerm) -> Self {
        Self {
            source_term: t.source_term,
            translation: t.translation,
            start: t.start,
            end: t.end,
            tier: t.tier.into(),
        }
    }
}

/// Hình dạng OUTPUT của [`GlossaryInjectionStatus`] — BA giá trị không được collapse
/// (§Always spec 4.7). `kind` là TAG, cùng khuôn hand-rolled
/// `commands::promptset::PromptImportTierPreviewWire::kind` (một chuỗi `&'static str` phân
/// biệt, KHÔNG một `#[serde(tag = …)]` của serde — tệp này không đúc thêm quy ước tag mới).
/// `injected`/`suppressed_by_pending_overlap` LUÔN đi cùng nhau: cả hai `Some` khi
/// `kind == "asked"`, cả hai `None` khi `kind == "not_asked"` — không có tổ hợp thứ ba.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct GlossaryInjectionStatusWire {
    pub kind: &'static str,
    pub injected: Option<Vec<InjectedGlossaryTermWire>>,
    pub suppressed_by_pending_overlap: Option<Vec<SuppressedGlossaryTermWire>>,
    pub pending_matched: Option<Vec<PendingGlossaryTermWire>>,
}

impl From<GlossaryInjectionStatus> for GlossaryInjectionStatusWire {
    fn from(status: GlossaryInjectionStatus) -> Self {
        match status {
            GlossaryInjectionStatus::NotAsked => Self {
                kind: "not_asked",
                injected: None,
                suppressed_by_pending_overlap: None,
                pending_matched: None,
            },
            GlossaryInjectionStatus::Asked {
                injected,
                suppressed_by_pending_overlap,
                pending_matched,
            } => Self {
                kind: "asked",
                injected: Some(injected.into_iter().map(Into::into).collect()),
                suppressed_by_pending_overlap: Some(
                    suppressed_by_pending_overlap
                        .into_iter()
                        .map(Into::into)
                        .collect(),
                ),
                pending_matched: Some(pending_matched.into_iter().map(Into::into).collect()),
            },
        }
    }
}

/// Output shape of [`PendingGlossaryTerm`]: a matched entry still awaiting its translation.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct PendingGlossaryTermWire {
    pub id: i64,
    pub source_term: String,
    pub start: usize,
    pub end: usize,
    pub tier: GlossaryTierWire,
}

impl From<PendingGlossaryTerm> for PendingGlossaryTermWire {
    fn from(t: PendingGlossaryTerm) -> Self {
        Self {
            id: t.id,
            source_term: t.source_term,
            start: t.start,
            end: t.end,
            tier: t.tier.into(),
        }
    }
}

/// Output shape of [`InjectedTmPair`]. `reference` is true for another person's pair.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct SimilarSegmentWire {
    pub source_text: String,
    pub target_text: String,
    /// `"mine"` or `"others"` (AD-47 ⑥).
    pub side: &'static str,
    /// `"work"` or `"global"`.
    pub tier: &'static str,
    pub percent: u8,
    pub reference: bool,
}

impl From<InjectedTmPair> for SimilarSegmentWire {
    fn from(p: InjectedTmPair) -> Self {
        Self {
            source_text: p.source_text,
            target_text: p.target_text,
            side: match p.side {
                PairSide::Mine => "mine",
                PairSide::Others => "others",
            },
            tier: match p.tier {
                TmTier::Work => "work",
                TmTier::Global => "global",
            },
            percent: p.percent,
            reference: p.reference,
        }
    }
}

/// Output shape of [`TmInjectionStatus`], same `kind` tag as [`GlossaryInjectionStatusWire`]:
/// `"not_asked"` (no marker in the body) is distinct from `"searched"` (even with an empty list).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct TmInjectionStatusWire {
    pub kind: &'static str,
    pub similar_segments: Option<Vec<SimilarSegmentWire>>,
    /// Matching pairs left out by the pair cap; `None` exactly when `kind == "not_asked"`.
    pub omitted_count: Option<usize>,
    /// Distinct pairs the "only mine" switch kept out before the cap (AD-57); `None` exactly
    /// when `kind == "not_asked"`, 0 when the switch is off.
    pub hidden_count: Option<usize>,
}

impl From<TmInjectionStatus> for TmInjectionStatusWire {
    fn from(status: TmInjectionStatus) -> Self {
        match status {
            TmInjectionStatus::NotAsked => Self {
                kind: "not_asked",
                similar_segments: None,
                omitted_count: None,
                hidden_count: None,
            },
            TmInjectionStatus::Searched {
                pairs,
                omitted_count,
                hidden_count,
            } => Self {
                kind: "searched",
                similar_segments: Some(pairs.into_iter().map(Into::into).collect()),
                omitted_count: Some(omitted_count),
                hidden_count: Some(hidden_count),
            },
        }
    }
}

/// Hình dạng OUTPUT của [`PromptPieceKind`] — cùng khuôn tag `kind` hand-rolled với
/// [`GlossaryInjectionStatusWire`]/[`TmInjectionStatusWire`]: `"authored"` | `"glossary"` |
/// `"source_segment"` | `"tm"`. **SỬA loop 2, finding P7** — `"source_segment"` là biến thể
/// MỚI (trước đây câu nguồn ánh xạ vào `"authored"`); xem doc-comment
/// [`core::ai::rag::PromptPieceKind::SourceSegment`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PromptPieceKindWire {
    Authored,
    Glossary,
    SourceSegment,
    Tm,
}

impl From<PromptPieceKind> for PromptPieceKindWire {
    fn from(k: PromptPieceKind) -> Self {
        match k {
            PromptPieceKind::Authored => PromptPieceKindWire::Authored,
            PromptPieceKind::Glossary => PromptPieceKindWire::Glossary,
            PromptPieceKind::SourceSegment => PromptPieceKindWire::SourceSegment,
            PromptPieceKind::Tm => PromptPieceKindWire::Tm,
        }
    }
}

/// Hình dạng OUTPUT của [`PromptPiece`] — Story 4.7 loop 1, finding B1. Màn hình vẽ TỪNG mảnh
/// bằng `kind` của nó thay vì tô cả `prompt` cùng một màu; nối `.text` của toàn bộ `pieces`
/// theo đúng thứ tự phải cho lại `prompt` TỪNG BYTE (đối chứng ở `ai_prompt_contract.rs` và ở
/// `tests/frontend/aiPromptInspector.test.ts`).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct PromptPieceWire {
    pub kind: PromptPieceKindWire,
    pub text: String,
}

impl From<PromptPiece> for PromptPieceWire {
    fn from(p: PromptPiece) -> Self {
        Self {
            kind: p.kind.into(),
            text: p.text,
        }
    }
}

/// Hình dạng OUTPUT của [`InjectionLedger`] — không trường nào bị bỏ (§Always spec 4.7: "the
/// ledger already carries … the screen must not drop them again").
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct InjectionLedgerWire {
    pub glossary: GlossaryInjectionStatusWire,
    pub tm: TmInjectionStatusWire,
    pub unknown_markers: Vec<String>,
    pub source_segment_missing: bool,
    pub pieces: Vec<PromptPieceWire>,
}

impl From<InjectionLedger> for InjectionLedgerWire {
    fn from(l: InjectionLedger) -> Self {
        Self {
            glossary: l.glossary.into(),
            tm: l.tm.into(),
            unknown_markers: l.unknown_markers,
            source_segment_missing: l.source_segment_missing,
            pieces: l.pieces.into_iter().map(Into::into).collect(),
        }
    }
}

// ═════════════════════════════════════════════════════════════════════════════════
// Bản ghi DUY NHẤT của phiên (Decision 2 + §Never spec 4.7: "no new table … the shape
// `PendingPromptImportState` already established")
// ═════════════════════════════════════════════════════════════════════════════════

/// Kết quả của MỘT lượt [`assemble_and_record_prompt`] — mang chuỗi prompt, TOÀN VẸN ledger
/// (`core::ai::rag::InjectionLedger` thật, không phải mirror — chỉ chuyển sang wire lúc ra
/// dây, xem [`AssembledPromptWire`]) và ĐỊNH DANH của thứ đã tạo ra nó (§Always spec 4.7:
/// "The record carries the identity of what produced it — which segment, which prompt set,
/// which tier — so a record from an earlier segment cannot be read as describing the segment
/// now focused").
///
/// 🔵 **THÊM 2026-09-21 (Story 4.8, Phase 2) — `sent_at`/`sent_model`.** `deferred-work.md:10666`
/// đòi bản ghi NÀY rộng ra với "sự thật đã GỬI", thay vì một bản ghi thứ hai (Quyết định 2, spec
/// 4.8). Cả hai `None` ở MỌI lượt [`assemble_and_record_prompt`] chạy — hàm đó KHÔNG BAO GIỜ đặt
/// chúng, kể cả khi ghi ĐÈ một bản ghi cũ đã từng gửi (một lượt lắp lại prompt cho inspector là
/// một prompt CHƯA gửi, dù bản ghi trước nó có gửi hay không). Chỉ [`mark_prompt_as_sent`] —
/// gọi bởi `commands::aitranslate` SAU khi một lượt gửi thật đã THÀNH CÔNG (`TranslateOutcome::Done`)
/// — đặt `Some`. `Some`/`None` phân biệt "chưa từng gửi" khỏi "đã gửi", cùng kỷ luật BA-TRẠNG-THÁI
/// của root `AGENTS.md` — không một chuỗi rỗng đóng vai "chưa gửi".
#[derive(Debug, Clone)]
pub struct AssembledPromptRecord {
    pub prompt: String,
    /// System prompt resolved when this record was assembled; `None` when none is sent.
    pub system: Option<String>,
    /// The sentence's source exactly as it was when this record was assembled. Never on the wire.
    pub source_text: String,
    pub ledger: InjectionLedger,
    pub segment_id: i64,
    pub chapter_id: i64,
    pub prompt_set_name: String,
    pub prompt_set_tier: PromptSetTier,
    /// Ngày giờ UTC (ISO-8601, lấy qua `strftime` của SQLite) của lượt GỬI THẬT gần nhất thành
    /// công cho ĐÚNG bản ghi này — `None` cho tới khi có một lượt gửi. Xem khối 🔵 ở trên.
    pub sent_at: Option<String>,
    /// Tên mô hình đã GỬI — có thể khác `AiConfigField::Model` hiện đang cấu hình nếu người
    /// dùng đổi mô hình SAU lượt gửi này; bản ghi giữ đúng cái nó đã DÙNG, không cái đang cấu
    /// hình bây giờ.
    pub sent_model: Option<String>,
    /// Provider-reported usage of the send that stamped `sent_at`; `None` when the provider
    /// returned none or the send was a batch. Never a zero stand-in.
    pub sent_usage: Option<AiTranslateUsageWire>,
    /// Shared clock with [`AiCallRecord::stamp`]: the newer record wins when both name a segment.
    pub stamp: u64,
}

static RECORD_CLOCK: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

fn next_record_stamp() -> u64 {
    RECORD_CLOCK.fetch_add(1, std::sync::atomic::Ordering::SeqCst) + 1
}

/// Kiểu state Tauri quản lý cho [`AssembledPromptRecord`] — `None` == chưa lắp prompt nào
/// trong phiên này (I/O Matrix "Nothing recorded yet … this is a state, not an error"). Cùng
/// khuôn `commands::promptset::PendingPromptImportState` (`Mutex<Option<T>>` trần, không một
/// bọc riêng — `commands/project/mod.rs::OpenWorkState` là tiền lệ của chính hình dạng này).
pub type LastAssembledPromptState = std::sync::Mutex<Option<AssembledPromptRecord>>;

/// Hình dạng OUTPUT của [`AssembledPromptRecord`] — thứ cả hai lệnh trả về. `prompt_set_tier`
/// tái dùng [`PromptSetTierWire`] của `commands::promptset` (đúng tầng, đúng ý nghĩa — không
/// đúc một bản chép Global/Work thứ ba khi bộ prompt đã có sẵn một cái đúng của chính nó).
#[derive(Debug, Clone, serde::Serialize)]
pub struct AssembledPromptWire {
    pub prompt: String,
    pub system: Option<String>,
    pub segment_id: i64,
    pub chapter_id: i64,
    pub prompt_set_name: String,
    pub prompt_set_tier: PromptSetTierWire,
    pub ledger: InjectionLedgerWire,
    /// Xem doc-comment [`AssembledPromptRecord::sent_at`] — `None` cho tới lượt gửi THẬT đầu
    /// tiên thành công cho bản ghi này (Story 4.8, Phase 2).
    pub sent_at: Option<String>,
    /// Xem doc-comment [`AssembledPromptRecord::sent_model`].
    pub sent_model: Option<String>,
    /// Xem [`AssembledPromptRecord::sent_usage`].
    pub sent_usage: Option<AiTranslateUsageWire>,
    /// `Some` when the record is a grouped call's, `None` for a one-sentence record.
    pub call: Option<AiCallInfoWire>,
}

/// Which grouped call a record belongs to and what the requested segment is in it.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct AiCallInfoWire {
    pub operation_id: u64,
    pub call_index: u32,
    /// Segments the call translates, in block order (block `n` is element `n - 1`).
    pub segment_ids: Vec<i64>,
    pub context_segment_ids: Vec<i64>,
    /// `"translate"` or `"context"`: what the requested segment is in this call.
    pub requested_role: &'static str,
    /// The block number of the requested segment; `None` for `"context"`.
    pub block_number: Option<u32>,
}

impl From<AssembledPromptRecord> for AssembledPromptWire {
    fn from(r: AssembledPromptRecord) -> Self {
        Self {
            prompt: r.prompt,
            system: r.system,
            segment_id: r.segment_id,
            chapter_id: r.chapter_id,
            prompt_set_name: r.prompt_set_name,
            prompt_set_tier: r.prompt_set_tier.into(),
            ledger: r.ledger.into(),
            sent_at: r.sent_at,
            sent_model: r.sent_model,
            sent_usage: r.sent_usage,
            call: None,
        }
    }
}

/// LẮP RÁP một prompt cho `segment_id` bằng bộ prompt hiệu lực tên `prompt_set_name`, rồi GHI
/// bản ghi DUY NHẤT của phiên (đè bản ghi cũ, nếu có) — **hàm thuần, đây là thứ test gọi**.
/// Đúng Decision 2 (spec 4.7): đây là nhịp DUY NHẤT lắp ráp; [`read_last_assembled_prompt`]
/// không bao giờ gọi lại các bước dưới đây.
///
/// Thứ tự kiểm: bộ prompt hiệu lực TRƯỚC (không cần Tác phẩm đang mở để phân giải hai tầng,
/// cùng `prompt_set_list`), rồi Tác phẩm/Chương/segment SAU (cần `OpenWork` thật để đọc câu
/// nguồn). Đây là một lựa chọn thứ tự khi CẢ HAI đều thiếu, không phải một hợp đồng —
/// I/O Matrix của spec không xếp hạng ưu tiên hai ca.
///
/// # Lỗi
/// - `global.db` vắng mặt ⇒ `store.open_failed`;
/// - đường đọc Store trượt ⇒ lỗi kho, truyền từ [`resolve_two_tiers`]/[`gather_glossary_context`];
/// - `prompt_set_name` là `None`/rỗng, hoặc không khớp bộ nào đã phân giải ⇒
///   `ai_prompt.no_set_selected` — I/O Matrix "No set selected";
/// - chưa có Tác phẩm nào đang mở ⇒ `work.none_open` (tái dùng
///   [`crate::commands::chapter::no_work_open`], KHÔNG một khoá thứ hai cho cùng câu);
/// - `segment_id` không có trong Chương đang mở ⇒ `ai_prompt.segment_not_in_chapter` —
///   I/O Matrix "an id the chapter does not hold", khoá RIÊNG của ca này (khác `WorkNoneOpen`:
///   Tác phẩm ĐANG MỞ, chỉ riêng id này lạ).
pub fn assemble_and_record_prompt(
    global: Option<&Store>,
    open: Option<&OpenWork>,
    record: &LastAssembledPromptState,
    prompt_set_name: Option<&str>,
    segment_id: i64,
) -> Result<AssembledPromptWire, IpcError> {
    assemble_and_record_prompt_with_tm(
        global,
        open,
        record,
        prompt_set_name,
        segment_id,
        &mut TmRowsCache::default(),
    )
}

/// TM rows read once and reused by every sentence of one prepare (batch). Stays empty while the
/// prompt body has no `{{tm_similar_segments}}` marker.
#[derive(Default)]
pub struct TmRowsCache(Option<TmRows>);

/// [`assemble_and_record_prompt`] with a caller-owned [`TmRowsCache`], so a batch reads TM once.
pub fn assemble_and_record_prompt_with_tm(
    global: Option<&Store>,
    open: Option<&OpenWork>,
    record: &LastAssembledPromptState,
    prompt_set_name: Option<&str>,
    segment_id: i64,
    tm_cache: &mut TmRowsCache,
) -> Result<AssembledPromptWire, IpcError> {
    assemble_record_with_tm(global, open, record, prompt_set_name, segment_id, tm_cache)
        .map(AssembledPromptWire::from)
}

/// [`assemble_and_record_prompt_with_tm`] returning the record itself, so a caller reads the
/// `source_text` that belongs to the prompt it just recorded.
pub fn assemble_record_with_tm(
    global: Option<&Store>,
    open: Option<&OpenWork>,
    record: &LastAssembledPromptState,
    prompt_set_name: Option<&str>,
    segment_id: i64,
    tm_cache: &mut TmRowsCache,
) -> Result<AssembledPromptRecord, IpcError> {
    let global_store = global.ok_or_else(store_is_missing)?;
    let resolver = open
        .map(|w| w.scope.clone())
        .unwrap_or_else(ScopeResolver::global_only);
    let work_store = open.map(|w| &w.store);
    let mut resolved = resolve_two_tiers(
        &resolver,
        global_store,
        work_store,
        PromptSetKind::Translate,
    )?;

    let Some(name) = prompt_set_name.map(str::trim).filter(|n| !n.is_empty()) else {
        return Err(no_set_selected());
    };
    let Some(set) = resolved.remove(name) else {
        return Err(no_set_selected());
    };

    let open_work = open.ok_or_else(crate::commands::chapter::no_work_open)?;
    let chapter = crate::commands::segment::read_open_chapter_segments(Some(open_work))?;
    let Some(row) = chapter.segments.iter().find(|s| s.id == segment_id) else {
        return Err(segment_not_in_chapter(segment_id, chapter.chapter_id));
    };
    let sentence = row.source_text.as_str();
    let source_lang = open_work.meta.source_lang.as_str();

    let plan_segments: Vec<PlanSegment> = chapter
        .segments
        .iter()
        .map(|s| PlanSegment {
            id: s.id,
            is_omitted: s.is_omitted,
            translated: !s.target_text.trim().is_empty(),
        })
        .collect();
    let selected = std::collections::BTreeSet::from([segment_id]);
    let plan = plan_calls(&plan_segments, PlanScope::Selection(&selected));

    let glossary = gather_glossary_context(
        &set.body,
        &resolver,
        global_store,
        work_store,
        source_lang,
        sentence,
    )?;
    if tm_cache.0.is_none() {
        tm_cache.0 = load_tm_rows(&set.body, global_store, work_store)
            .map_err(|e| crate::commands::segment::tm_lookup_failed(&e))?;
    }
    let tm = gather_tm_context(tm_cache.0.as_ref(), &resolver, source_lang, sentence)
        .map_err(|e| crate::commands::segment::tm_lookup_failed(&e))?;

    let mut entries: Vec<CallPromptEntry<'_>> = Vec::new();
    for call_entry in plan.iter().flat_map(|c| c.entries.iter()) {
        match *call_entry {
            CallEntry::Context(id) => {
                if let Some(neighbour) = chapter.segments.iter().find(|s| s.id == id) {
                    entries.push(CallPromptEntry::Context {
                        source_text: &neighbour.source_text,
                        target_text: &neighbour.target_text,
                    });
                }
            }
            CallEntry::Translate(_) => entries.push(CallPromptEntry::Segment {
                source_text: sentence,
                glossary: glossary.clone(),
                tm: tm.clone(),
            }),
        }
    }
    if !entries
        .iter()
        .any(|e| matches!(e, CallPromptEntry::Segment { .. }))
    {
        entries = vec![CallPromptEntry::Segment {
            source_text: sentence,
            glossary: glossary.clone(),
            tm: tm.clone(),
        }];
    }
    let (prompt, ledger) = assemble_call_prompt(&set.body, &entries);
    let system =
        Some(system_with_variant_format(
            crate::core::aiconfig::resolve_system_prompt(
                &crate::core::aiconfig::resolve_two_tiers(&resolver, global_store, work_store)?,
            )
            .as_deref(),
        ));

    let record_value = AssembledPromptRecord {
        prompt,
        system,
        source_text: sentence.to_owned(),
        ledger,
        segment_id,
        chapter_id: chapter.chapter_id,
        prompt_set_name: set.name,
        prompt_set_tier: set.tier,
        // Mot lot LAP RAP KHONG BAO GIO la mot lot GUI (Quyet dinh 2, spec 4.8) -- ke ca khi no
        // GHI DE mot ban ghi cu DA tung gui, prompt MOI nay la mot prompt CHUA gui.
        sent_at: None,
        sent_model: None,
        sent_usage: None,
        stamp: next_record_stamp(),
    };

    let mut guard = record
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    *guard = Some(record_value.clone());
    drop(guard);

    Ok(record_value)
}

/// ĐỌC lại bản ghi hiện tại của phiên — KHÔNG lắp ráp gì, KHÔNG chạm `Store`/`OpenWork`
/// (Decision 2: nhịp mở màn hình soi prompt). **Hàm thuần, đây là thứ test gọi.**
///
/// `None` ⇔ chưa có lượt [`assemble_and_record_prompt`] nào chạy trong phiên này — I/O Matrix
/// "Nothing recorded yet … this is a state, not an error" (§Always spec 4.7: "no record yet
/// this session" tách hẳn khỏi "a record whose prompt is empty" — một bản ghi RỖNG vẫn là
/// `Some`, mang `prompt: String::new()`, không phải `None`).
pub fn read_last_assembled_prompt(
    record: &LastAssembledPromptState,
) -> Option<AssembledPromptWire> {
    let guard = record
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    guard.clone().map(AssembledPromptWire::from)
}

pub fn read_record_or_report_unmanaged(
    record: Option<&LastAssembledPromptState>,
    report: impl FnOnce(&str),
) -> Option<AssembledPromptWire> {
    let Some(record) = record else {
        report(
            "ai_prompt[read_record] LastAssembledPromptState chua duoc quan ly -- loi cau hinh setup()",
        );
        return None;
    };
    read_last_assembled_prompt(record)
}

/// Rộng bản ghi DUY NHẤT với sự thật đã GỬI — Story 4.8, Phase 2 (`deferred-work.md:10666`).
/// **Hàm thuần, đây là thứ test gọi.** Gọi bởi `commands::aitranslate` SAU khi một lượt gửi
/// thật đã trả về `TranslateOutcome::Done` — KHÔNG BAO GIỜ gọi từ [`assemble_and_record_prompt`]
/// (Quyết định 2, spec 4.8: hai chỗ gọi cùng MỘT hàm ghi; đây là NỬA THÊM riêng của đường gửi,
/// không phải một lượt ghi thứ hai đường lắp ráp).
///
/// No-op khi bản ghi hiện tại đã ĐỔI — không chỉ đổi SEGMENT (`record.segment_id != segment_id`,
/// caret rời sang segment khác trong lúc lượt gửi còn chạy, I/O Matrix spec 4.8: "the call keeps
/// running and lands against the segment it started on"), mà cả khi CÙNG segment nhưng bản ghi
/// đã bị GHI ĐÈ bởi một lượt lắp ráp mới hơn (`record.prompt != sent_prompt`).
///
/// 🔴 **SỬA (rà soát) — so cả `prompt`, không chỉ `segment_id`.** Nút "soi prompt" (FR71) không
/// bị khoá bởi trạng thái dịch — người dùng bấm dịch RỒI bấm soi lại CÙNG segment đó trước khi
/// lượt dịch trả lời được, và `assemble_and_record_prompt` ghi đè bản ghi bằng một prompt MỚI
/// (cùng `segment_id`, nội dung có thể khác — Glossary/bộ prompt hiệu lực có thể đã đổi giữa hai
/// lượt). Nếu lượt gửi CŨ sau đó `Done`, so `segment_id` một mình sẽ đóng dấu "đã gửi" lên đúng
/// bản ghi MỚI mà người dùng chỉ mới LẮP RÁP để soi, chưa từng gửi — một lời nói dối trên màn
/// hình mà FR71 tồn tại để tránh. `prompt` đã sẵn có trong bản ghi (không cần trường mới):
/// chỗ gọi (`commands::aitranslate`) truyền lại ĐÚNG chuỗi nó đã gửi, và stamp chỉ áp dụng khi
/// chuỗi đó KHỚP TỪNG BYTE với `record.prompt` hiện tại.
///
/// Không mang `IpcError`: mọi nguyên nhân khiến hàm này thành no-op (chưa từng lắp prompt trong
/// phiên, bản ghi đã đổi segment, hoặc bản ghi đã bị thay bằng một prompt khác) đều là tình
/// huống bình thường, không phải một thất bại của LƯỢT GỬI vốn đã thành công.
pub fn mark_prompt_as_sent(
    record: &LastAssembledPromptState,
    segment_id: i64,
    sent_prompt: &str,
    sent_system: Option<&str>,
    model: &str,
    sent_at: &str,
    usage: Option<AiTranslateUsageWire>,
) {
    let mut guard = record
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    if let Some(r) = guard.as_mut()
        && r.segment_id == segment_id
        && r.prompt == sent_prompt
        && r.system.as_deref() == sent_system
    {
        r.sent_at = Some(sent_at.to_owned());
        r.sent_model = Some(model.to_owned());
        r.sent_usage = usage;
    }
}

// ═════════════════════════════════════════════════════════════════════════════════
// Grouped calls (AD-60): one prompt per call, records keyed by (operation, call)
// ═════════════════════════════════════════════════════════════════════════════════

/// Everything an operation reads once and reuses for every call: the effective prompt set, the
/// system message, the resolved Glossary, the TM rows under the Work's current "only mine" switch.
pub struct OperationPromptContext {
    resolver: ScopeResolver,
    body: String,
    prompt_set_name: String,
    prompt_set_tier: PromptSetTier,
    system: Option<String>,
    source_lang: String,
    tm_rows: Option<TmRows>,
    glossary: Option<GlossarySnapshot>,
}

impl OperationPromptContext {
    /// The system prompt resolved from Work, Global, default; `None` when none is sent.
    pub fn resolved_system(&self) -> Option<&str> {
        self.system.as_deref()
    }

    pub fn prompt_set_name(&self) -> &str {
        &self.prompt_set_name
    }

    pub fn prompt_set_tier(&self) -> PromptSetTier {
        self.prompt_set_tier
    }
}

/// Reads the prompt set, the system prompt, the Glossary and the TM rows, once per operation.
pub fn prepare_operation_prompt(
    global: Option<&Store>,
    open: Option<&OpenWork>,
    prompt_set_name: Option<&str>,
) -> Result<OperationPromptContext, IpcError> {
    let global_store = global.ok_or_else(store_is_missing)?;
    let resolver = open
        .map(|w| w.scope.clone())
        .unwrap_or_else(ScopeResolver::global_only);
    let work_store = open.map(|w| &w.store);
    let mut resolved = resolve_two_tiers(
        &resolver,
        global_store,
        work_store,
        PromptSetKind::Translate,
    )?;

    let Some(name) = prompt_set_name.map(str::trim).filter(|n| !n.is_empty()) else {
        return Err(no_set_selected());
    };
    let Some(set) = resolved.remove(name) else {
        return Err(no_set_selected());
    };
    let open_work = open.ok_or_else(crate::commands::chapter::no_work_open)?;

    let tm_rows = load_tm_rows(&set.body, global_store, work_store)
        .map_err(|e| crate::commands::segment::tm_lookup_failed(&e))?;
    let glossary = load_glossary_snapshot(&set.body, &resolver, global_store, work_store)?;
    let resolved_system = crate::core::aiconfig::resolve_system_prompt(
        &crate::core::aiconfig::resolve_two_tiers(&resolver, global_store, work_store)?,
    );
    Ok(OperationPromptContext {
        system: resolved_system,
        source_lang: open_work.meta.source_lang.clone(),
        resolver,
        body: set.body,
        prompt_set_name: set.name,
        prompt_set_tier: set.tier,
        tm_rows,
        glossary,
    })
}

/// One element of a call, as the planner and the chapter snapshot name it.
#[derive(Debug, Clone, Copy)]
pub enum CallSpec<'a> {
    Context {
        source_text: &'a str,
        target_text: &'a str,
    },
    Segment {
        source_text: &'a str,
    },
}

/// Assembles one call's prompt from the operation context, matching each sentence against the
/// operation's Glossary and TM snapshots.
pub fn assemble_call(
    context: &OperationPromptContext,
    specs: &[CallSpec<'_>],
) -> Result<(String, InjectionLedger), IpcError> {
    let mut entries: Vec<CallPromptEntry<'_>> = Vec::with_capacity(specs.len());
    for spec in specs {
        entries.push(match *spec {
            CallSpec::Context {
                source_text,
                target_text,
            } => CallPromptEntry::Context {
                source_text,
                target_text,
            },
            CallSpec::Segment { source_text } => CallPromptEntry::Segment {
                source_text,
                glossary: gather_glossary_context_from_snapshot(
                    &context.body,
                    context.glossary.as_ref(),
                    &context.source_lang,
                    source_text,
                ),
                tm: gather_tm_context(
                    context.tm_rows.as_ref(),
                    &context.resolver,
                    &context.source_lang,
                    source_text,
                )
                .map_err(|e| crate::commands::segment::tm_lookup_failed(&e))?,
            },
        });
    }
    Ok(assemble_call_prompt(&context.body, &entries))
}

#[derive(Debug, Clone)]
pub struct RecordedSegment {
    pub segment_id: i64,
    pub source_text: String,
    pub source_hash: String,
}

/// What one grouped call sent, keyed by `(operation_id, call_index)`.
#[derive(Debug, Clone)]
pub struct AiCallRecord {
    pub operation_id: u64,
    pub call_index: u32,
    pub stamp: u64,
    pub prompt: String,
    pub system: String,
    /// The segments the call translates, in block order.
    pub segments: Vec<RecordedSegment>,
    pub context_segment_ids: Vec<i64>,
    pub ledger: InjectionLedger,
    pub chapter_id: i64,
    pub prompt_set_name: String,
    pub prompt_set_tier: PromptSetTier,
    pub model: String,
    pub sent_at: Option<String>,
    pub sent_usage: Option<AiTranslateUsageWire>,
}

pub fn next_call_record_stamp() -> u64 {
    next_record_stamp()
}

const MAX_CALL_RECORDS: usize = 64;

#[derive(Debug, Default)]
pub struct AiCallRecords {
    records: std::collections::VecDeque<AiCallRecord>,
}

impl AiCallRecords {
    pub fn put(&mut self, record: AiCallRecord) {
        self.records
            .retain(|r| (r.operation_id, r.call_index) != (record.operation_id, record.call_index));
        self.records.push_back(record);
        while self.records.len() > MAX_CALL_RECORDS {
            self.records.pop_front();
        }
    }

    pub fn get(&self, operation_id: u64, call_index: u32) -> Option<&AiCallRecord> {
        self.records
            .iter()
            .find(|r| (r.operation_id, r.call_index) == (operation_id, call_index))
    }

    pub fn mark_sent(
        &mut self,
        operation_id: u64,
        call_index: u32,
        sent_at: &str,
        usage: Option<AiTranslateUsageWire>,
    ) {
        if let Some(r) = self
            .records
            .iter_mut()
            .find(|r| (r.operation_id, r.call_index) == (operation_id, call_index))
        {
            r.sent_at = Some(sent_at.to_owned());
            r.sent_usage = usage;
        }
    }

    pub fn clear(&mut self) {
        self.records.clear();
    }
}

pub type AiCallRecordsState = std::sync::Mutex<AiCallRecords>;

fn call_record_wire(record: &AiCallRecord, segment_id: i64) -> AssembledPromptWire {
    let position = record
        .segments
        .iter()
        .position(|s| s.segment_id == segment_id);
    AssembledPromptWire {
        prompt: record.prompt.clone(),
        system: Some(record.system.clone()),
        segment_id,
        chapter_id: record.chapter_id,
        prompt_set_name: record.prompt_set_name.clone(),
        prompt_set_tier: record.prompt_set_tier.into(),
        ledger: record.ledger.clone().into(),
        sent_at: record.sent_at.clone(),
        sent_model: record.sent_at.as_ref().map(|_| record.model.clone()),
        sent_usage: record.sent_usage,
        call: Some(AiCallInfoWire {
            operation_id: record.operation_id,
            call_index: record.call_index,
            segment_ids: record.segments.iter().map(|s| s.segment_id).collect(),
            context_segment_ids: record.context_segment_ids.clone(),
            requested_role: if position.is_some() {
                "translate"
            } else {
                "context"
            },
            block_number: position.and_then(|i| u32::try_from(i + 1).ok()),
        }),
    }
}

/// The newest record that names `segment_id` as a sentence to translate, whether it is a
/// grouped call's or the one-sentence record; failing that the newest call that only shows it
/// as context; failing that the one-sentence record as it stands.
pub fn read_prompt_record_for_segment(
    single: &LastAssembledPromptState,
    calls: &AiCallRecordsState,
    segment_id: i64,
) -> Option<AssembledPromptWire> {
    let single_guard = single
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let calls_guard = calls
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);

    let single_hit = single_guard
        .as_ref()
        .filter(|r| r.segment_id == segment_id)
        .map(|r| r.stamp);
    let call_hit = calls_guard
        .records
        .iter()
        .filter(|r| r.segments.iter().any(|s| s.segment_id == segment_id))
        .max_by_key(|r| r.stamp);

    match (single_hit, call_hit) {
        (Some(single_stamp), Some(call)) if call.stamp > single_stamp => {
            Some(call_record_wire(call, segment_id))
        }
        (Some(_), _) => single_guard.clone().map(AssembledPromptWire::from),
        (None, Some(call)) => Some(call_record_wire(call, segment_id)),
        (None, None) => calls_guard
            .records
            .iter()
            .filter(|r| r.context_segment_ids.contains(&segment_id))
            .max_by_key(|r| r.stamp)
            .map(|r| call_record_wire(r, segment_id))
            .or_else(|| single_guard.clone().map(AssembledPromptWire::from)),
    }
}

pub fn clear_call_records_on_work_close(records: &AiCallRecordsState) {
    records
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner)
        .clear();
}

/// Xoá bản ghi phiên khi Tác phẩm đang mở ĐÓNG — `segment_id`/`chapter_id` là khoá hàng của
/// CHÍNH `project.db` sắp đóng; mở một Tác phẩm KHÁC có thể trùng số đó NGẪU NHIÊN (hai
/// `.atproj` khác nhau đều đánh số lại từ 1), nên để bản ghi sống qua lượt mở sẽ đọc sai
/// "đúng Chương/segment này" cho một Tác phẩm nó chưa từng thấy.
///
/// ⚠️ **SỬA 2026-09-18, lượt rà soát build** — trước bản sửa, ba dòng này nằm THẲNG trong
/// `lib.rs::close_open_work` (một `fn` KHÔNG `pub`, không cách nào gọi được từ
/// `src-tauri/tests/*.rs`) và không một ca nào canh chúng. Cùng khuôn hai người láng giềng
/// đã có tiền lệ — `commands::promptset::clear_pending_prompt_import_work_tier` và
/// `commands::glossary::clear_pending_import_for_tier`, cả hai đều là `pub fn` RIÊNG, được
/// `lib.rs::close_open_work` GỌI XUỐNG chứ không viết tay tại chỗ, và cả hai đều có ca đơn vị
/// trực tiếp (`glossary_import_dialog_contract.rs`) — hàm này giờ theo đúng khuôn đó, để
/// [`the_record_is_cleared_when_the_open_work_closes`] (`ai_prompt_contract.rs`) canh được
/// nó mà không cần dựng ứng dụng.
pub fn clear_last_assembled_prompt_on_work_close(record: &LastAssembledPromptState) {
    let mut guard = record
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    *guard = None;
}

/// Hai vỏ `#[tauri::command]`. **Không một quy tắc nào sống ở đây.**
pub mod wire {
    use super::{
        AiCallRecordsState, AssembledPromptWire, LastAssembledPromptState,
        read_prompt_record_for_segment,
    };
    use crate::commands::project::OpenWorkState;
    use crate::core::i18n::IpcError;
    use crate::core::store::Store;

    /// `try_state`, không `state()` — cùng lý do mọi vỏ khác của kho.
    /// Async: reads the whole open chapter and matches the Glossary per segment.
    #[tauri::command(async)]
    pub fn ai_prompt_assemble(
        app: tauri::AppHandle,
        prompt_set_name: Option<String>,
        segment_id: i64,
    ) -> Result<AssembledPromptWire, IpcError> {
        use tauri::Manager as _;

        let global = app.try_state::<Store>();
        let work_state = app.try_state::<OpenWorkState>();
        let guard = work_state
            .as_ref()
            .map(|s| s.lock().unwrap_or_else(std::sync::PoisonError::into_inner));
        let open = guard.as_ref().and_then(|g| g.as_ref());

        let Some(record_state) = app.try_state::<LastAssembledPromptState>() else {
            // Khong bao gio xay ra tren duong san pham: `LastAssembledPromptState` duoc
            // `app.manage` VO DIEU KIEN o `open_work_slot` (lib.rs), cung khuon
            // `OpenWorkState`. Nhanh nay chi con lai vi mot loi cau hinh setup() -- cung
            // khuon `prompt_set_open_import_preview` da ghi cho `PendingPromptImportState`.
            eprintln!(
                "ai_prompt[assemble] LastAssembledPromptState chua duoc quan ly -- loi cau hinh setup()"
            );
            return Err(IpcError::new(
                "ai_prompt.record_state_missing",
                crate::core::i18n::MessageKey::Unknown,
                std::collections::BTreeMap::new(),
                false,
            ));
        };

        super::assemble_and_record_prompt(
            global.as_deref(),
            open,
            record_state.inner(),
            prompt_set_name.as_deref(),
            segment_id,
        )
    }

    /// Không `Result`: "chưa có bản ghi nào" là một TRẠNG THÁI, không một lỗi (I/O Matrix).
    /// `LastAssembledPromptState` chưa được quản lý đọc y hệt "chưa có bản ghi nào" — cùng
    /// khuôn `prompt_set_list` đọc `OpenWorkState` vắng mặt y hệt "chưa mở Tác phẩm nào".
    ///
    /// With `segment_id` the newest record that translates that segment wins, grouped call or
    /// one-sentence; without it the one-sentence record is returned as before.
    #[tauri::command]
    pub fn ai_prompt_read_record(
        app: tauri::AppHandle,
        segment_id: Option<i64>,
    ) -> Option<AssembledPromptWire> {
        use tauri::Manager as _;

        let record_state = app.try_state::<LastAssembledPromptState>();
        if let Some(segment_id) = segment_id
            && let Some(record) = record_state.as_deref()
            && let Some(calls) = app.try_state::<AiCallRecordsState>()
        {
            return read_prompt_record_for_segment(record, calls.inner(), segment_id);
        }
        super::read_record_or_report_unmanaged(record_state.as_deref(), |msg| eprintln!("{msg}"))
    }
}
