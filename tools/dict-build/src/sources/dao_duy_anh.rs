//! One JSONL line, one entry, one sense: splitting on ` - ` would cut glosses that contain
//! a hyphen, and the schema has no domain column, so `field` becomes a `(…) ` gloss prefix.

use std::io::BufRead;

use serde_json::Value;

use crate::model::{ParseIssue, RawEntry, RawSense};

pub const SOURCE_CODE: &str = "dao-duy-anh";

pub const SOURCE_VERSION: &str = "OCR dự án từ archive.org han-viet-tu-dien-gian-yeu-dao-duy-anh (bản 2009), soát 2026-12-01, sha256 final.jsonl 65df5f6c86d8";

pub fn parse<R: BufRead>(reader: R) -> impl Iterator<Item = Result<RawEntry, ParseIssue>> {
    reader.lines().enumerate().filter_map(move |(idx, line)| {
        let line_no = idx + 1;
        let issue = |reason: String| {
            Some(Err(ParseIssue {
                line: line_no,
                reason,
            }))
        };
        let raw = match line {
            Ok(l) => l,
            Err(e) => return issue(format!("I/O error: {e}")),
        };
        if raw.trim().is_empty() {
            return None;
        }
        let value: Value = match serde_json::from_str(&raw) {
            Ok(v) => v,
            Err(e) => return issue(format!("invalid JSON: {e}")),
        };
        let text = |key: &str| {
            value
                .get(key)
                .and_then(Value::as_str)
                .map(str::trim)
                .filter(|s| !s.is_empty())
        };

        let Some(han) = text("han") else {
            return issue("empty or missing 'han' (headword)".to_string());
        };
        let Some(read) = text("read") else {
            return issue("empty or missing 'read' (Han-Viet reading)".to_string());
        };
        let Some(body) = text("gloss").or_else(|| text("raw")) else {
            return issue("empty 'gloss' and 'raw'".to_string());
        };
        let gloss = match text("field") {
            Some(field) => format!("({field}) {body}"),
            None => body.to_string(),
        };

        Some(Ok(RawEntry {
            lang: "zh".to_string(),
            headword: han.to_string(),
            headword_simp: None,
            reading: None,
            han_viet: Some(read.to_string()),
            nom_reading: None,
            senses: vec![RawSense {
                pos: None,
                pos_lang: None,
                gloss,
                note: text("ghi_chu").map(str::to_string),
                examples: Vec::new(),
                citations: Vec::new(),
            }],
        }))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(input: &str) -> Vec<Result<RawEntry, ParseIssue>> {
        parse(input.as_bytes()).collect()
    }

    #[test]
    fn compound_becomes_one_entry_with_one_sense() {
        let out = run(r#"{"read":"cách chức","han":"革職","kind":"từ","gloss":"Cách chức."}"#);
        let e = out[0].as_ref().unwrap();
        assert_eq!(e.lang, "zh");
        assert_eq!(e.headword, "革職");
        assert_eq!(e.han_viet.as_deref(), Some("cách chức"));
        assert_eq!(e.senses.len(), 1);
        assert_eq!(e.senses[0].gloss, "Cách chức.");
        assert_eq!(e.senses[0].note, None);
    }

    #[test]
    fn field_prefixes_the_gloss() {
        let out = run(r#"{"read":"a bàng","han":"阿旁","field":"Phật","gloss":"Quỉ đầu trâu."}"#);
        assert_eq!(
            out[0].as_ref().unwrap().senses[0].gloss,
            "(Phật) Quỉ đầu trâu."
        );
    }

    #[test]
    fn review_note_goes_to_sense_note() {
        let out = run(r#"{"read":"x","han":"顧恤","gloss":"g","ghi_chu":"Sách in 冠軍"}"#);
        assert_eq!(
            out[0].as_ref().unwrap().senses[0].note.as_deref(),
            Some("Sách in 冠軍")
        );
    }

    #[test]
    fn missing_han_is_an_issue_and_parsing_continues() {
        let out = run(
            "{\"read\":\"x\",\"han\":\"\",\"gloss\":\"g\"}\n{\"read\":\"y\",\"han\":\"字\",\"gloss\":\"g\"}",
        );
        assert_eq!(out[0].as_ref().unwrap_err().line, 1);
        assert!(out[1].is_ok());
    }

    #[test]
    fn raw_stands_in_for_a_missing_gloss_and_both_empty_is_an_issue() {
        let out = run(
            "{\"read\":\"x\",\"han\":\"字\",\"raw\":\"thô\"}\n{\"read\":\"x\",\"han\":\"字\",\"gloss\":\"\"}",
        );
        assert_eq!(out[0].as_ref().unwrap().senses[0].gloss, "thô");
        assert!(out[1].is_err());
    }

    #[test]
    fn broken_json_is_an_issue_with_its_line() {
        let out = run("{\"read\":\"x\",\"han\":\"字\",\"gloss\":\"g\"}\n{not json");
        assert!(out[0].is_ok());
        assert_eq!(out[1].as_ref().unwrap_err().line, 2);
    }

    #[test]
    fn duplicate_han_keeps_every_line() {
        let out = run(
            "{\"read\":\"a\",\"han\":\"字\",\"gloss\":\"g1\"}\n{\"read\":\"b\",\"han\":\"字\",\"gloss\":\"g2\"}",
        );
        assert_eq!(out.iter().filter(|r| r.is_ok()).count(), 2);
    }

    #[test]
    fn source_code_matches_its_source_meta() {
        assert_eq!(SOURCE_CODE, crate::sources_meta::DAO_DUY_ANH.code);
    }
}
