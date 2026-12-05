| Bug | Expected signal | SimUX persona | Keyboard sweep | axe-core | Single-prompt LLM |
| --- | --- | --- | --- | --- | --- |
| B1 | `data_loss_on_error` | 2/5 (missed) | no | no | no |
| B2 | `error_not_identified` | 1/5 (missed) | no | no | no |
| B3 | `error_not_actionable` | 2/5 (missed) | no | no | no |
| B4 | `duplicate_submission` | 1/5 (missed) | no | no | no |
| B5 | `destructive_without_confirm` | 5/5 (found, baseline too) | no | no | no |
| B6 | `redundant_entry` | 5/5 (found, baseline too) | no | no | no: label |
| B7 | `recall_required` | 5/5 (found, attributed) | no | no | no: error_not_identified |
| B8 | `lost_location` | 5/5 (found, attributed) | no | no | no: redundant_entry |
| B9 | `no_progress_indicator` | 5/5 (found, baseline too) | no | no | no: destructive_without_confirm |
| B10 | `label_unintelligible` | 0/5 (missed) | no | no | yes: error_not_identified, label_unintelligible |
| B11 | `instruction_unintelligible` | 5/5 (found, attributed) | no | no | yes: instruction_unintelligible |
| B12 | `system_language` | 5/5 (found, baseline too) | no | no | no |
| B13 | `status_not_announced` | 5/5 (found, attributed) | no | no | no |
| B14 | `non_semantic_control` | 5/5 (found, baseline too) | yes: unreachable_control | no | no: recall_required |
| B15 | `no_structure` | 5/5 (found, attributed) | no | yes: landmark-one-main, page-has-heading-one | no: redundant_entry |
| B16 | `focus_order_illogical` | 5/5 (found, attributed) | no | yes: tabindex | no |
| B17 | `focus_not_visible` | 5/5 (found, attributed) | no | no | no |
| B18 | `mis_tap_consequence` | 3/5 (missed) | no | no | no: destructive_without_confirm, label |
| B19 | `target_too_small` | 4/5 (found, attributed) | no | no | no: redundant_entry |
| B20 | `reflow_failure` | 5/5 (found, attributed) | no | no | no |
| B21 | `focus_obscured` | 5/5 (found, attributed) | no | no | no: error_not_identified |
| B22 | `text_clipped` | 5/5 (found, attributed) | no | no | no |
| B23 | `key_info_buried` | 5/5 (found, attributed) | no | no | no |
| B24 | `cta_below_fold` | 5/5 (found, attributed) | no | no | no |
| B25 | `headings_not_descriptive` | 5/5 (found, attributed) | no | no | no |
| B26 | `timeout_no_warning` | 5/5 (found, attributed) | no | no | no |
| B27 | `state_lost_on_reload` | 5/5 (found, attributed) | no | no | no: no_progress_indicator |
| B28 | `no_loading_feedback` | 5/5 (found, attributed) | no | no | no |
| B29 | `network_failure_silent` | 5/5 (found, attributed) | no | no | no |
| B30 | `help_unreachable` | 5/5 (found, attributed) | no | no | no: error_not_identified |
| B31 | `help_inconsistent` | 5/5 (found, attributed) | no | no | no: error_not_identified |
| B32 | `inconsistent_identification` | 5/5 (found, attributed) | no | no | no: no_way_back |
| B33 | `inconsistent_navigation` | 5/5 (found, attributed) | no | no | no |
| B34 | `no_enter_submit` | 5/5 (found, attributed) | no | no | no: label |
| B35 | `no_bulk_action` | 5/5 (found, attributed) | no | no | no: recall_required |
| B36 | `data_lost_on_timeout` | 5/5 (found, attributed) | no | no | no: error_not_identified |
| SB-01 | `image-alt` | not run | no | yes: image-alt | yes: image-alt |
| SB-02 | `button-name` | not run | no | yes: button-name | yes: button-name |
| SB-03 | `label` | not run | no | yes: label | yes: label |
| SB-04 | `keyboard_trap` | not run | yes: keyboard_trap | no | no: no_way_back |
| SB-05 | `unreachable_control` | not run | yes: unreachable_control | no | no |
| **Detected** | | 30/41 | 3/41 | 5/41 | 5/41 |
