//! The single arbitration of a segment's translation origin (AD-50 rule 4, AD-31 origin table).
//!
//! Compares text with the stored baseline, never a dirty flag. Confirm, merge and split all
//! read it; nothing else in the crate compares `target_text` with the baseline.

use unicode_normalization::UnicodeNormalization;

use crate::core::tm::PairOrigin;

/// The origin arbitration yields for one segment.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Arbitrated {
    /// Empty text after `trim`: no translation, so no origin to declare (`''`).
    Unsigned,
    PairOrigin(PairOrigin),
}

impl Arbitrated {
    /// The stored spelling (`''` for [`Arbitrated::Unsigned`]).
    #[must_use]
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Unsigned => "",
            Self::PairOrigin(pair_origin) => pair_origin.as_str(),
        }
    }
}

/// `baseline_translation_origin` holds a value outside the closed set (AD-47 ⑥).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UnknownBaselineOrigin(pub String);

/// Text differing from the baseline (`trim` + NFC), or an empty baseline origin, means the user
/// wrote it; otherwise the baseline origin carries over.
pub fn arbitrate(
    target_text: &str,
    baseline_target_text: &str,
    baseline_translation_origin: &str,
) -> Result<Arbitrated, UnknownBaselineOrigin> {
    let target: String = target_text.trim().nfc().collect();
    if target.is_empty() {
        return Ok(Arbitrated::Unsigned);
    }
    let baseline: String = baseline_target_text.trim().nfc().collect();
    if target != baseline || baseline_translation_origin.is_empty() {
        return Ok(Arbitrated::PairOrigin(PairOrigin::SelfTranslated));
    }
    PairOrigin::from_stored(baseline_translation_origin)
        .map(Arbitrated::PairOrigin)
        .ok_or_else(|| UnknownBaselineOrigin(baseline_translation_origin.to_owned()))
}

/// How many variant texts a one-sentence call can hand to a promote (AD-70): the number of
/// variants the call asks the model for.
pub const SIBLING_TEXTS_MAX: usize = 3;

/// AD-70 rule 6: the stored text is, byte for byte, one of `sibling_texts` AND still carries the
/// baseline of a write that was not the user's (`arbitrate` yields `Other`). The caller must read
/// all three stored values in the transaction that writes.
pub fn is_untouched_sibling(
    target_text: &str,
    baseline_target_text: &str,
    baseline_translation_origin: &str,
    sibling_texts: &[String],
) -> bool {
    sibling_texts.iter().any(|text| text == target_text)
        && matches!(
            arbitrate(
                target_text,
                baseline_target_text,
                baseline_translation_origin
            ),
            Ok(Arbitrated::PairOrigin(PairOrigin::Other))
        )
}

/// One stored version, as far as [`version_matching_text`] needs it.
#[derive(Debug, Clone, Copy)]
pub struct VersionText<'a> {
    pub id: i64,
    pub target_text: &'a str,
}

/// The version that stands for `text`: the largest `id` whose `target_text` equals `text` after
/// `trim` + NFC (the comparison `arbitrate` uses). `None` when no version matches. The "in use"
/// label and the origin a restore hands to the next confirm both come from this one function.
pub fn version_matching_text<'a>(
    versions: impl IntoIterator<Item = VersionText<'a>>,
    text: &str,
) -> Option<i64> {
    let wanted: String = text.trim().nfc().collect();
    versions
        .into_iter()
        .filter(|version| {
            let candidate: String = version.target_text.trim().nfc().collect();
            candidate == wanted
        })
        .map(|version| version.id)
        .max()
}
