# Showcase pages

Six polished, self-contained demo pages (no external files, so they work as
pasted HTML, which runs offline). Each one has real usability and
accessibility problems built in for SimUX to find. They are for demos and
trying out the tool. They are **not** the ground-truth test app (`test-app/`
and `SEEDED_BUGS.md`): there is no clean twin, and no evaluation counts them.

## How to run one

1. In the web app open **New check**, choose **Paste HTML** (or **Upload**)
   and give it one file from this folder.
2. Turn on **Rule scan** and/or **Persona task**, then pick the personas listed
   for that page.
3. For a persona task, copy the **Task** and **Goal** from the table below
   (goal role `heading`, goal name as shown).

## The pages

| Page | UI style | Task (paste as is) | Goal (heading) | Personas |
| --- | --- | --- | --- | --- |
| `lumen-checkout.html` | Minimal Swiss e-commerce | Change the quantity to 2, choose Express delivery, enter the name Sara Khan, the email sara.khan@example.com, card number 4242 4242 4242 4242, expiry 08/29 and CVC 123, then place the order. | Order confirmed | P1 Error-prone, P4 Screen reader, P6 Touch, P11 Help-seeker, P14 Older adult |
| `orbit-transfer.html` | Glassmorphism fintech mobile app | Send 250 rupees to Amina Yusuf and confirm the transfer. | Money sent | P2 Memoryless, P3 Low literacy, P9 Interrupted, P11 Help-seeker, P14 Older adult |
| `atlas-journeys.html` | Editorial illustrated travel site | Book the Kyoto in Bloom trip for 2 travellers departing in April 2027. | Trip booked | P6 Touch, P7 Low vision, P8 Skimmer, P14 Older adult |
| `pulse-studio.html` | Risograph print poster | Book the 7:00 pm Vinyasa Flow class on Thursday. | Class booked | P4 Screen reader, P5 Keyboard only |
| `helix-desk.html` | Dark developer-tool dashboard | P1: Delete the spam ticket about a free cruise. → goal `Ticket deleted`. P13: Archive every open ticket. → goal `Inbox zero`. P13: Add a ticket titled Printer jam on floor 3, team code T-402, priority High. → goal `Ticket created`. P11: Add a ticket titled Laptop will not charge for the IT team with priority High. → goal `Ticket created` | see task | P1 Error-prone, P11 Help-seeker, P13 Power user |
| `habitat-settings.html` | Claymorphism bento dashboard | Set the living room light to Warm, the temperature to 21 degrees and turn on the night alarm, saving each screen. | All set | P12 Habitual, P11 Help-seeker, P2 Memoryless, P1 Error-prone |

P10 Slow connection is not on any page. Its network delays and failures only
apply to test-app pages that have a known endpoint, and a pasted page has none.

## What is wrong with each page, and who finds it

Persona findings depend on what the persona actually does: a typo, a double
press or a mis-tap is random (seeded). A run can finish without hitting a
problem, so try two or three seeds before you say a problem was missed.
Rule-scan results are deterministic.

### lumen-checkout.html

| Problem | Found by | Signal |
| --- | --- | --- |
| Any validation error clears **every** field, including the valid ones | P1 | `data_loss_on_error` |
| The error says only "Something went wrong. Please try again." | P1 | `error_not_actionable` |
| "Place order" stays enabled, so a double press sends two orders | P1 | `duplicate_submission` |
| The confirmation appears in plain text, outside any live region | P4 | `status_not_announced` |
| Heart and share buttons have no name; the product image has no alt | P4, scan | `unnamed_control`, `image_only_info`, axe `button-name`, `image-alt` |
| Quantity −/+ are 18 px, with a 16 px "Remove item" 4 px away that removes at once; delivery rows are 18 px | P6, P14, scan | `target_too_small`, `mis_tap_consequence`, axe `target-size` |
| Card, expiry and CVC are labelled only by placeholder; email is `type=text` | scan | `placeholder_only_label`, `weak_input_type` |
| No help or contact anywhere; no navigation or link home | P11, scan | `help_unreachable`, `no_help_near_form`, `no_way_out` |

### orbit-transfer.html

| Problem | Found by | Signal |
| --- | --- | --- |
| The reference TRX-58214 is shown on screen 1 and must be typed on screen 3, which does not show it | P2 | `recall_required` |
| All three screens share one title ("Orbit") and one heading ("Send money"), with no "Step N of 3" | P2, P9 | `lost_location`, `no_progress_indicator`, `no_resume_cue` |
| The send button reads "Effectuate remittance disbursement"; the terms are legal jargon | P3 | `label_unintelligible`, `instruction_unintelligible` |
| Errors are internal codes (`ERR_REF_MISMATCH_409`, `ERR_FIELD_REQUIRED`) | P3 | `system_language` |
| After 5 idle minutes the session ends with no warning and every answer is cleared | P9, P14 | `timeout_no_warning`, `data_lost_on_timeout` |
| The flow lives only in page memory, so a reload goes back to screen 1 | P9 | `state_lost_on_reload` |
| The fee note box has a fixed height, so enlarged text is cut off | P14, P7 | `text_clipped` |
| No help or contact | P11, scan | `help_unreachable`, `no_help_near_form` |

### atlas-journeys.html

| Problem | Found by | Signal |
| --- | --- | --- |
| The booking bar is a fixed 1040 px row: on a phone or at 400% zoom, "Book this trip" is off to the right | P7, P6 | `reflow_failure` |
| A fixed sale banner covers the bottom of the screen (most of it on a small or zoomed screen), over the focused field | P7 | `focus_obscured` |
| The deposit notice has a fixed height, so enlarged text is cut off | P7, P14 | `text_clipped` |
| Sections are headed "Section 1", "More info" and "Other" | P8 | `headings_not_descriptive` |
| Traveller −/+ are 20 px | P6, P14 | `target_too_small` |
| The banner's close button has no name; low-contrast text | P4, scan | `unnamed_control`, axe `button-name`, `color-contrast` |
| Three "Read more" links; three "Details" links to different trips | scan | `vague_link_text`, `same_name_different_place` |

### pulse-studio.html

| Problem | Found by | Signal |
| --- | --- | --- |
| Looks structured, but has no real headings or landmarks (styled `div`s) | P4 | `no_structure` |
| Day tabs and "Book" pills are `div`s with click handlers: no role, no keyboard | P4, P5, scan | `non_semantic_control`, `keyboard_unreachable`, sweep `unreachable_control` |
| `*:focus { outline: none }` with nothing in its place | P5 | `focus_not_visible` |
| Positive `tabindex`: Tab goes to the footer email first, then jumps up to search | P5 | `focus_order_illogical` |
| Tab and Shift+Tab cycle inside the promo-code box forever | P5, scan | `keyboard_trap_in_task`, sweep `keyboard_trap` |
| Class and coach images have no alt | P4, scan | `image_only_info`, axe `image-alt` |

### helix-desk.html

| Problem | Found by | Signal |
| --- | --- | --- |
| "Delete ticket N" deletes at once, with no confirmation and no undo (archive asks first) | P1 | `destructive_without_confirm` |
| Ten tickets need ten archive-and-confirm pairs; there is no select-all | P13 | `no_bulk_action` |
| The quick-add fields are not a form, so Enter does nothing | P13 | `no_enter_submit` |
| "Team code" (T-402 for IT) is never explained, and there is no help | P11, scan | `help_unreachable`, `no_help_near_form` |
| Grey-on-white text | scan | axe `color-contrast` |

### habitat-settings.html

| Problem | Found by | Signal |
| --- | --- | --- |
| The same save action is called "Save", then "Apply", then "Update" | P12 | `inconsistent_identification` |
| On the last screen "Delete my settings" sits where Save was, and resets at once | P12, P1 | `capture_consequence`, `destructive_without_confirm` |
| The Rooms navigation changes order on every screen | P12 | `inconsistent_navigation` |
| "Help" is at the top on screen 1, at the bottom on screen 2 and missing on screen 3 | P11 | `help_inconsistent` |
| Every screen has the title "Habitat" and the heading "Settings", with no step count | P2 | `lost_location`, `no_progress_indicator` |
| Muted text below contrast minimum | scan | axe `color-contrast` |
