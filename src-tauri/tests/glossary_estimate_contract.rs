//! FR137: the pre-import Glossary estimate. Pure layer only; the estimate must agree with the
//! real scan (`scan_candidates_controlled`) chapter by chapter, and an unknown number is never 0.

use std::collections::HashSet;

use auratranslate_lib::core::glossary::scan::{ScanOutcome, scan_candidates_controlled};
use auratranslate_lib::core::glossary::surnames::COMMON_SURNAMES;
use auratranslate_lib::core::glossary::{
    DictionaryProbe, EstimateExclusions, EstimateOutcome, estimate_import_candidates,
};
use auratranslate_lib::core::matching::MatchLang;

fn chapter(sentence_for: impl Fn(usize) -> String, count: usize) -> Vec<String> {
    (0..count).map(sentence_for).collect()
}

fn han(plane: u32, i: usize) -> char {
    char::from_u32(0x4E00 + plane * 0x400 + i as u32).expect("valid code point")
}

fn fixture() -> Vec<Vec<String>> {
    vec![
        chapter(
            |i| {
                format!(
                    "{}萧炎{}遇到了{}药老{}。",
                    han(0, i),
                    han(1, i),
                    han(2, i),
                    han(3, i)
                )
            },
            8,
        ),
        chapter(
            |i| {
                format!(
                    "{}萧炎{}和{}林动{}。",
                    han(0, i),
                    han(1, i),
                    han(2, i),
                    han(3, i)
                )
            },
            8,
        ),
        chapter(|_| "普通的一天过去了。".to_owned(), 8),
    ]
}

fn real_scan_union(
    chapters: &[Vec<String>],
    threshold: u32,
    known: &HashSet<&str>,
    excluded: &HashSet<String>,
) -> usize {
    let mut union: HashSet<String> = HashSet::new();
    for segments in chapters {
        let refs: Vec<&str> = segments.iter().map(String::as_str).collect();
        let mut probe = |term: &str| {
            if known.contains(term) {
                DictionaryProbe::Known
            } else {
                DictionaryProbe::Missing
            }
        };
        let mut never = || false;
        let ScanOutcome::Completed(found) = scan_candidates_controlled(
            &refs,
            MatchLang::Zh,
            threshold,
            COMMON_SURNAMES,
            &mut probe,
            &mut never,
        ) else {
            panic!("the real scan must complete on the fixture");
        };
        union.extend(
            found
                .into_iter()
                .map(|c| c.source_term)
                .filter(|t| !excluded.contains(t)),
        );
    }
    union.len()
}

#[test]
fn the_exact_estimate_equals_the_union_of_the_real_per_chapter_scans_minus_the_glossary() {
    let chapters = fixture();
    let known: HashSet<&str> = ["药老"].into_iter().collect();
    let excluded: HashSet<String> = ["林动".to_owned()].into_iter().collect();

    let mut probe = |term: &str| {
        if known.contains(term) {
            DictionaryProbe::Known
        } else {
            DictionaryProbe::Missing
        }
    };
    let mut never = || false;
    let estimate = estimate_import_candidates(
        &chapters,
        MatchLang::Zh,
        5,
        COMMON_SURNAMES,
        &EstimateExclusions {
            glossary_terms: excluded.clone(),
            pending_terms: HashSet::new(),
        },
        &mut probe,
        &mut never,
    );

    let mut missing_everything = |_: &str| DictionaryProbe::Missing;
    let mut never_cancelled = || false;
    let first_chapter: Vec<&str> = chapters[0].iter().map(String::as_str).collect();
    let second_chapter: Vec<&str> = chapters[1].iter().map(String::as_str).collect();
    for (segments, term) in [(first_chapter, "药老"), (second_chapter, "林动")] {
        let ScanOutcome::Completed(found) = scan_candidates_controlled(
            &segments,
            MatchLang::Zh,
            5,
            COMMON_SURNAMES,
            &mut missing_everything,
            &mut never_cancelled,
        ) else {
            panic!("the real scan must complete on the fixture");
        };
        assert!(
            found.iter().any(|c| c.source_term == term),
            "`{term}` must pass the threshold so the exclusion/Known path is reached: {found:?}"
        );
    }

    let expected = real_scan_union(&chapters, 5, &known, &excluded);
    assert!(expected > 0, "the fixture must queue something");
    assert_eq!(estimate, EstimateOutcome::Estimated(expected));
}

#[test]
fn the_threshold_applies_per_chapter_not_to_the_total() {
    let chapters = vec![
        chapter(|_| "唯一的名字叫做罗峰。".to_owned(), 3),
        chapter(|_| "唯一的名字叫做罗峰。".to_owned(), 3),
    ];
    let mut never = || false;
    let mut missing = |_: &str| DictionaryProbe::Missing;
    let estimate = estimate_import_candidates(
        &chapters,
        MatchLang::Zh,
        5,
        COMMON_SURNAMES,
        &EstimateExclusions::default(),
        &mut missing,
        &mut never,
    );
    assert_eq!(
        estimate,
        EstimateOutcome::Estimated(0),
        "3 + 3 occurrences never reach 5 inside one chapter, as in the real scan"
    );
}

#[test]
fn an_inconclusive_probe_makes_the_estimate_inconclusive_not_zero() {
    let chapters = fixture();
    let mut never = || false;
    let mut inconclusive = |_: &str| DictionaryProbe::Inconclusive;
    let estimate = estimate_import_candidates(
        &chapters,
        MatchLang::Zh,
        5,
        COMMON_SURNAMES,
        &EstimateExclusions::default(),
        &mut inconclusive,
        &mut never,
    );
    assert_eq!(estimate, EstimateOutcome::Inconclusive);
}

#[test]
fn a_cancelled_estimate_reports_cancelled() {
    let chapters = fixture();
    let mut cancelled = || true;
    let mut missing = |_: &str| DictionaryProbe::Missing;
    let estimate = estimate_import_candidates(
        &chapters,
        MatchLang::Zh,
        5,
        COMMON_SURNAMES,
        &EstimateExclusions::default(),
        &mut missing,
        &mut cancelled,
    );
    assert_eq!(estimate, EstimateOutcome::Cancelled);
}

#[test]
fn a_glossary_term_in_the_other_han_form_is_excluded_but_a_verbatim_pending_one_is_too() {
    let chapters = vec![chapter(
        |i| {
            let around = |plane: u32| char::from_u32(0x4E00 + plane * 0x400 + i as u32).unwrap();
            format!("{}林動{}。", around(0), around(1))
        },
        8,
    )];
    let estimate_with = |excluded: EstimateExclusions| {
        let mut probe = |_: &str| DictionaryProbe::Missing;
        let mut never = || false;
        let EstimateOutcome::Estimated(count) = estimate_import_candidates(
            &chapters,
            MatchLang::Zh,
            5,
            COMMON_SURNAMES,
            &excluded,
            &mut probe,
            &mut never,
        ) else {
            panic!("the estimate must complete");
        };
        count
    };
    let simplified: HashSet<String> = ["林动".to_owned()].into_iter().collect();

    let nothing = estimate_with(EstimateExclusions::default());
    let glossary = estimate_with(EstimateExclusions {
        glossary_terms: simplified.clone(),
        pending_terms: HashSet::new(),
    });
    let pending_other_form = estimate_with(EstimateExclusions {
        glossary_terms: HashSet::new(),
        pending_terms: simplified,
    });
    let pending_verbatim = estimate_with(EstimateExclusions {
        glossary_terms: HashSet::new(),
        pending_terms: ["林動".to_owned()].into_iter().collect(),
    });

    assert!(nothing > 0, "the fixture must queue something");
    assert_eq!(glossary, nothing - 1);
    assert_eq!(pending_other_form, nothing);
    assert_eq!(pending_verbatim, nothing - 1);
}

#[test]
fn a_fragment_of_a_glossary_term_is_excluded_from_the_estimate() {
    let chapters = vec![chapter(
        |i| format!("{}大紀{}。", han(0, i + 1), han(1, i)),
        8,
    )];
    let estimate_with = |glossary_terms: HashSet<String>| {
        let mut probe = |_: &str| DictionaryProbe::Missing;
        let mut never = || false;
        let EstimateOutcome::Estimated(count) = estimate_import_candidates(
            &chapters,
            MatchLang::Zh,
            5,
            COMMON_SURNAMES,
            &EstimateExclusions {
                glossary_terms,
                pending_terms: HashSet::new(),
            },
            &mut probe,
            &mut never,
        ) else {
            panic!("the estimate must complete");
        };
        count
    };

    let nothing = estimate_with(HashSet::new());
    let covered = estimate_with(["大纪元".to_owned()].into_iter().collect());

    assert!(nothing > 0, "the fixture must queue something");
    assert_eq!(covered, nothing - 1);
}
