//! Bí mật khoá API — Story 4.3, FR65/FR67/NFR11. Đây là chỗ DUY NHẤT ngoài `core/ai/` được
//! phép gọi tên crate `keyring` và `keyring_core` (AD-29, `core/ai/mod.rs`) — khoá API là một domain CẤU HÌNH
//! hai tầng cùng `core/aiconfig/mod.rs`, không phải logic dịch, và cùng lý lẽ đó nó không
//! biết `TranslationProvider`, không gọi ra mạng, không tên `crate::core::ai`/`super::ai`.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! 🔴 MỘT ENTRY KEYCHAIN CHO TOÀN ỨNG DỤNG — GLOBAL-ONLY, KHÔNG THEO TÁC PHẨM
//! ─────────────────────────────────────────────────────────────────────────────
//! Quyết định Ice 2026-09-17 (§Intent spec 4.3): FR68 chỉ khai `provider`/`model`/tham số
//! sinh là hai tầng; FR67 và các AC của story này không nhắc gì đến tầng. Một khoá theo
//! từng Tác phẩm sẽ cần một định danh Tác phẩm ổn định làm một phần tên account CỘNG một
//! câu hỏi "mồ côi" chưa app nào trả lời được (không có danh mục nào theo dõi các entry đã
//! tạo theo Tác phẩm, nên xoá một Tác phẩm sẽ để lại một bí mật không ai còn tìm ra). Vì vậy
//! `set`/`delete`/`configured`/`read` dưới đây KHÔNG nhận tham số tầng — khác hẳn
//! `store::write_field`/`clear_field` của năm trường kia, hai bảng này KHÔNG cùng hình
//! dạng dù sống cạnh nhau. Từ chối một yêu cầu ở tầng Tác phẩm là việc của tầng LỆNH
//! (`commands::aiconfig`, Task 6/Phase 2) — module này không có khái niệm "tầng" để mà từ
//! chối.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! ⚠️ RAW-VALUE ACCESSOR — CHỈ ĐƯỢC GỌI TỪ TRONG `core/aiconfig/**`, CỘNG ĐÚNG MỘT TỆP NGOÀI
//! ─────────────────────────────────────────────────────────────────────────────
//! [`ApiKeySecret::expose_secret`] và [`read`] trả GIÁ TRỊ THẬT của khoá.
//! 🔵 **SỬA 2026-09-21 (Story 4.8, Phase 2)** — câu cũ ở đây nói "hôm nay KHÔNG chỗ nào gọi
//! chúng ngoài `core/aiconfig/**`"; nay SAI, đo trên mã thật:
//! `commands::aitranslate::prepare_translate_call` gọi cả hai để dựng request dịch thật ra
//! provider — đúng chỗ gọi mà câu cũ đã dự đoán. `tests/aiconfig_keychain_boundary.rs::
//! AI_TRANSLATE_KEYCHAIN_CALLER_FILE` khoá ranh giới lại đúng MỘT tệp đó, không mở rộng theo
//! tiền tố — Rust tự nó không chặn được `pub(crate)` bị gọi từ một module khác trong CÙNG
//! crate, nên phép quét văn bản là hàng rào thật, không phải một phép lịch sự.

use std::fmt;

use keyring::Entry;

/// Tên dịch vụ trên keychain hệ điều hành — khớp `identifier` của `tauri.conf.json`, để một
/// entry của ThoiXao không lẫn với ứng dụng khác trên cùng máy.
const KEYCHAIN_SERVICE: &str = "com.ztavi.thoixao";

/// Only read, moved from and deleted (AD-73 Rule 4).
const LEGACY_KEYCHAIN_SERVICE: &str = "com.auratranslate.desktop";

/// Tên tài khoản — CỐ ĐỊNH, không tham số hoá theo Tác phẩm hay người dùng: đúng một entry
/// cho toàn ứng dụng (xem doc-comment đầu tệp §Global-only).
const KEYCHAIN_ACCOUNT: &str = "ai_provider_api_key";

/// Chuỗi thay thế khi hiển thị/log — KHÔNG BAO GIỜ là giá trị thật (§Always spec 4.3:
/// "no error message, parameter or log line interpolates the key or any prefix of it").
const REDACTED_PLACEHOLDER: &str = "<redacted>";

/// Giá trị khoá API — bọc một `String` mà `Debug`/`Display` đều CHE (§Always spec 4.3:
/// "Deriving `Debug` on it, or any struct holding it, is forbidden"). Không `derive(Debug)`
/// ở đây, và bất kỳ struct nào bọc kiểu này trong tương lai cũng không được `derive(Debug)`
/// — chỉ có cách viết tay mới ép người viết phải tự hỏi "trường này có được phép ra log
/// không".
pub struct ApiKeySecret(String);

impl ApiKeySecret {
    fn new(value: String) -> Self {
        Self(value)
    }

    /// Giá trị thô — xem cảnh báo ranh giới ở đầu tệp. `pub(crate)` để tầng lệnh CÓ THỂ
    /// biên dịch một chỗ gọi tương lai (Story 4.8) mà không phải sửa lại visibility ở đây;
    /// điều KHÔNG được phép là một chỗ gọi thật tồn tại hôm nay ngoài `core/aiconfig/**`.
    pub(crate) fn expose_secret(&self) -> &str {
        &self.0
    }
}

impl fmt::Debug for ApiKeySecret {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "ApiKeySecret({REDACTED_PLACEHOLDER})")
    }
}

impl fmt::Display for ApiKeySecret {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(REDACTED_PLACEHOLDER)
    }
}

/// Keychain hệ điều hành từ chối trả lời — khoá, quyền bị chặn, hoặc không có kho nền tảng
/// nào khởi tạo được (`keyring::Error::NoDefaultStore` và mọi biến thể khác của
/// `keyring::Error` TRỪ `NoEntry`, vốn không phải một lỗi ở module này — xem [`delete`]/
/// [`configured`]/[`read`]). Domain này không phân biệt sâu hơn: I/O Matrix spec 4.3 chỉ
/// đòi "hành động thất bại và nói rõ, màn hình vẫn dùng được", không đòi một câu riêng cho
/// từng nguyên nhân nền tảng.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct KeychainUnavailable;

impl fmt::Display for KeychainUnavailable {
    /// KHÔNG DẤU (NFR16) — chẩn đoán cho log, không phải văn bản hiển thị.
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("aiconfig[keychain_unavailable]")
    }
}

impl std::error::Error for KeychainUnavailable {}

/// Tên biến thể `keyring::Error`, KHÔNG DẤU — chẩn đoán CHO LOG, không bao giờ phải là văn bản
/// hiển thị lẫn đi qua IPC (Quyết định 5, spec 4.10: "log the `keyring::Error` variant NAME,
/// never its message"). Kiểu là `#[non_exhaustive]` (`keyring-core-1.0.0`), nên nhánh cuối bọc
/// mọi biến thể mà một bản nâng cấp crate tương lai có thể thêm.
fn keyring_error_variant_name(err: &keyring::Error) -> &'static str {
    match err {
        keyring::Error::PlatformFailure(_) => "PlatformFailure",
        keyring::Error::NoStorageAccess(_) => "NoStorageAccess",
        keyring::Error::NoEntry => "NoEntry",
        keyring::Error::BadEncoding(_) => "BadEncoding",
        keyring::Error::BadDataFormat(_, _) => "BadDataFormat",
        keyring::Error::BadStoreFormat(_) => "BadStoreFormat",
        keyring::Error::TooLong(_, _) => "TooLong",
        keyring::Error::Invalid(_, _) => "Invalid",
        keyring::Error::Ambiguous(_) => "Ambiguous",
        keyring::Error::NoDefaultStore => "NoDefaultStore",
        keyring::Error::NotSupportedByStore(_) => "NotSupportedByStore",
        _ => "Unknown",
    }
}

/// Ghi TÊN biến thể `keyring::Error` ra chẩn đoán TRƯỚC khi hạ nó xuống [`KeychainUnavailable`]
/// (Quyết định 5, spec 4.10) — đường chẩn đoán DUY NHẤT, KHÔNG DẤU (NFR16), không bao giờ băng
/// qua IPC: `KeychainUnavailable` vẫn là lỗi trả về, y hệt trước bản sửa này. Một tên biến thể
/// phân biệt `NoStorageAccess` với `NoDefaultStore`, tức tách được "kho có mà không truy cập
/// được" khỏi "không kho nào khởi tạo được" — đúng chỗ mất chẩn đoán mà spec 4.10 §Intent nêu —
/// mà không mang theo giá trị thô của biến thể (một số biến thể bọc `PlatformError`/`Vec<u8>`,
/// chẩn đoán nền tảng, không phải khoá, nhưng đây chỉ log TÊN).
///
/// 🔵 **SỬA 2026-09-22 (vòng rà, Story 4.10).** Bản trước ở đây khai `NoStorageAccess` NGHĨA LÀ
/// "người dùng bấm Từ chối trên hộp thoại hệ điều hành". Đó là một GIẢ THIẾT viết thành sự thật:
/// biến thể này của `keyring` phủ cả một kho đang khoá hoặc không truy cập được, không riêng một
/// lượt từ chối cấp quyền. Tên biến thể vẫn là thứ đáng log; ý nghĩa CHÍNH XÁC của từng tên thì
/// đọc ở `keyring`, đừng đọc ở đây. Chưa lượt nào đo trên máy thật.
fn log_keyring_error(context: &str, err: &keyring::Error) {
    eprintln!(
        "aiconfig[keychain] {context} keyring_error_variant={}",
        keyring_error_variant_name(err)
    );
}

#[derive(Clone, Copy)]
pub(crate) enum KeyAccount {
    Main,
    Quick,
}

impl KeyAccount {
    fn as_str(self) -> &'static str {
        match self {
            Self::Main => KEYCHAIN_ACCOUNT,
            Self::Quick => "ai_quick_provider_api_key",
        }
    }
}

fn entry(account: KeyAccount) -> Result<Entry, KeychainUnavailable> {
    entry_in(KEYCHAIN_SERVICE, account)
}

fn entry_in(service: &str, account: KeyAccount) -> Result<Entry, KeychainUnavailable> {
    Entry::new(service, account.as_str()).map_err(|e| {
        log_keyring_error("entry_new", &e);
        KeychainUnavailable
    })
}

/// Ghi (hoặc thay) giá trị khoá — chỗ gọi đã qua [`super::validate_key`] trước khi tới đây
/// (§Always spec 4.3: "rejected before any keychain call"), nên hàm này không kiểm tra lại
/// hình dạng giá trị. Ghi đè một entry đã có KHÔNG tạo entry thứ hai — đây là hành vi của
/// chính `keyring`/nền tảng bên dưới (`set_password` trên một account đã tồn tại thay giá
/// trị tại chỗ), I/O Matrix "Overwrite an existing key".
pub(crate) fn set(value: &str) -> Result<(), KeychainUnavailable> {
    set_account(KeyAccount::Main, value)
}

pub(crate) fn set_account(account: KeyAccount, value: &str) -> Result<(), KeychainUnavailable> {
    entry(account)?.set_password(value).map_err(|e| {
        log_keyring_error("set_password", &e);
        KeychainUnavailable
    })
}

/// Xoá entry — "xoá khi không có entry nào" là THÀNH CÔNG (I/O Matrix spec 4.3: "post-state
/// is the requested one"), cùng luật `store::clear_field` của năm trường kia.
pub(crate) fn delete() -> Result<(), KeychainUnavailable> {
    delete_account(KeyAccount::Main)
}

pub(crate) fn delete_account(account: KeyAccount) -> Result<(), KeychainUnavailable> {
    let current = delete_in(KEYCHAIN_SERVICE, account);
    let legacy = delete_in(LEGACY_KEYCHAIN_SERVICE, account);
    current.and(legacy)
}

fn delete_in(service: &str, account: KeyAccount) -> Result<(), KeychainUnavailable> {
    match entry_in(service, account)?.delete_credential() {
        Ok(()) => Ok(()),
        Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => {
            log_keyring_error("delete_credential", &e);
            Err(KeychainUnavailable)
        }
    }
}

/// Whether the entry exists, never returning its value; on macOS asked by attribute search without
/// reading the secret. A missing entry is `Ok(false)`, not an error.
pub(crate) fn configured() -> Result<bool, KeychainUnavailable> {
    configured_account(KeyAccount::Main)
}

pub(crate) fn configured_account(account: KeyAccount) -> Result<bool, KeychainUnavailable> {
    if configured_in(KEYCHAIN_SERVICE, account)? {
        return Ok(true);
    }
    configured_in(LEGACY_KEYCHAIN_SERVICE, account)
}

fn configured_in(service: &str, account: KeyAccount) -> Result<bool, KeychainUnavailable> {
    let entry = entry_in(service, account)?;
    // Search specs are store-specific: Windows accepts only `pattern`, Secret Service names the
    // account `username`; only the macOS keychain store takes `service` + `user`.
    #[cfg(target_os = "macos")]
    {
        let spec =
            std::collections::HashMap::from([("service", service), ("user", account.as_str())]);
        match keyring_core::Entry::search(&spec) {
            Ok(found) => return Ok(!found.is_empty()),
            Err(keyring::Error::NotSupportedByStore(_)) => {}
            Err(e) => {
                log_keyring_error("search[configured]", &e);
                return Err(KeychainUnavailable);
            }
        }
    }
    match entry.get_password() {
        Ok(_) => Ok(true),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(e) => {
            log_keyring_error("get_password[configured]", &e);
            Err(KeychainUnavailable)
        }
    }
}

/// Fixed dummy key so a bench build reaches prompt assembly without the OS keychain.
#[cfg(feature = "nfr-bench")]
pub(crate) fn read() -> Result<Option<ApiKeySecret>, KeychainUnavailable> {
    Ok(Some(ApiKeySecret::new(
        "nfr-bench-dummy-api-key".to_owned(),
    )))
}

/// Đọc giá trị thô, bọc trong [`ApiKeySecret`] — Story 4.8 (`TranslationProvider`, AD-2).
///
/// 🔵 **SỬA 2026-09-21 (Story 4.8, Phase 2) — `#[allow(dead_code)]` gỡ bỏ, chỗ gọi đã có
/// thật.** `commands::aitranslate::prepare_translate_call` gọi hàm này để đọc khoá TRƯỚC khi
/// dựng `TranslateRequest`, đúng lời câu cũ đã hứa ("Story 4.8 là chỗ gọi đầu tiên"). Giữ
/// `#[allow]` sau khi có chỗ gọi thật là một lời nói dối về đồ thị gọi (root `AGENTS.md`).
/// `None` khi chưa cấu hình (khác lỗi keychain từ chối trả lời), cùng phân biệt `configured`.
#[cfg(not(feature = "nfr-bench"))]
pub(crate) fn read() -> Result<Option<ApiKeySecret>, KeychainUnavailable> {
    read_account(KeyAccount::Main)
}

pub(crate) fn read_account(
    account: KeyAccount,
) -> Result<Option<ApiKeySecret>, KeychainUnavailable> {
    match entry(account)?.get_password() {
        Ok(value) => return Ok(Some(ApiKeySecret::new(value))),
        Err(keyring::Error::NoEntry) => {}
        Err(e) => {
            log_keyring_error("get_password[read]", &e);
            return Err(KeychainUnavailable);
        }
    }
    let legacy = entry_in(LEGACY_KEYCHAIN_SERVICE, account)?;
    match legacy.get_password() {
        Ok(value) => {
            move_legacy_to_current(account, &legacy, &value);
            Ok(Some(ApiKeySecret::new(value)))
        }
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => {
            log_keyring_error("get_password[read_legacy]", &e);
            Err(KeychainUnavailable)
        }
    }
}

/// Writes the key under the current service, reads it back, and only then removes the legacy
/// entry; any failure is logged and leaves the legacy entry in place.
fn move_legacy_to_current(account: KeyAccount, legacy: &Entry, value: &str) {
    let Ok(current) = entry(account) else {
        return;
    };
    if let Err(e) = current.set_password(value) {
        log_keyring_error("set_password[migrate]", &e);
        return;
    }
    match current.get_password() {
        Ok(back) if back == value => {}
        Ok(_) => return,
        Err(e) => {
            log_keyring_error("get_password[migrate_verify]", &e);
            return;
        }
    }
    if let Err(e) = legacy.delete_credential() {
        log_keyring_error("delete_credential[migrate]", &e);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Phép kiểm THUẦN, không chạm keychain thật: `Debug`/`Display` của [`ApiKeySecret`]
    /// khớp CHÍNH XÁC hình dạng đã che, không chỉ "không chứa chuỗi thô" (một phép so
    /// `contains` sẽ tự dối khi giá trị thô trùng tình cờ với chính chuỗi thay thế).
    #[test]
    fn api_key_secret_debug_and_display_are_exactly_the_redacted_shape() {
        let secret = ApiKeySecret::new("sk-thi-du-mot-khoa-that".to_owned());

        assert_eq!(format!("{secret}"), REDACTED_PLACEHOLDER);
        assert_eq!(
            format!("{secret:?}"),
            format!("ApiKeySecret({REDACTED_PLACEHOLDER})")
        );
        assert_eq!(secret.expose_secret(), "sk-thi-du-mot-khoa-that");
    }
}
