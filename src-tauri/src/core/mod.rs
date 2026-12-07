//! Quy tắc nghiệp vụ của ThoiXao — mọi thứ frontend không được biết (AD-1).
//!
//! Một module cho một khái niệm miền, không phải cho một nhóm năng lực: nhóm C1–C10
//! là từ vựng sản phẩm và không xuất hiện trong tên module (Consistency Conventions).

// aura-allow-text: product display name for the About box and the TMX header; productName stays ASCII for file names
pub const DISPLAY_NAME: &str = "Thôi Xao";

pub mod ai;
pub mod aiconfig;
pub mod attribution;
pub mod chapter_delete;
pub mod cleanup;
pub mod convention;
pub mod delimited_text;
pub mod diacritics;
pub mod dict;
pub mod docx;
pub mod export;
pub mod genre;
pub mod glossary;
pub mod i18n;
pub mod identity_migration;
pub mod library;
pub mod lifecycle;
pub mod matching;
pub mod promptset;
pub mod quick_translation;
pub mod scope;
pub mod segment;
pub mod store;
pub mod tm;
pub mod update;
pub mod webimport;
