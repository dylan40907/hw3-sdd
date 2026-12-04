# HW3: Spec-Driven Development

17-626 Requirements for Information Systems. Project: Online Exam Delivery and Proctoring.
Prototype name: Fair Exam.

## Links

| Deliverable | Link |
|---|---|
| 1. GitHub Version 1 | [v1 tag](https://github.com/dylan40907/hw3-sdd/tree/v1) |
| 2. GitHub Version 2 | [v2 tag](https://github.com/dylan40907/hw3-sdd/tree/v2) |
| 3. Prototype V1 | https://dylan40907.github.io/hw3-sdd/v1/ |
| 4. Prototype V2 | https://dylan40907.github.io/hw3-sdd/v2/ |
| 5. Requirements Analysis and Learning Log | [docs/learning-log.md](docs/learning-log.md) |

Also: [goal model and sprint decisions](docs/goal-model.md), [initial spec](docs/initial-spec.md),
[traceability matrix and V1 evaluation](docs/traceability.md), Spec Kit artifacts for [V1](specs/001-fair-exam-prototype/) and [V2](specs/002-fair-exam-prototype-v2/).

## Assignment 4: Change Requests and Spec Maintenance

Packet C13. Selected change request: **A4-CR-2** (Jordan: keyboard and screen reader use of the help request).
Selected branch for V3: **living spec** (`a4-living-dylan40907`). The comparison is in section 4 of the learning log.

| Deliverable | Link |
|---|---|
| 1. Mode branches | Dylan Huang, living spec: [`a4-living-dylan40907`](https://github.com/dylan40907/hw3-sdd/tree/a4-living-dylan40907)<br>Ashley Qian, discarded spec: [`a4-discarded-ashley`](https://github.com/dylan40907/hw3-sdd/tree/a4-discarded-ashley) |
| 2. Prototype V3 | https://dylan40907.github.io/hw3-sdd/v3/ (V2 stays at https://dylan40907.github.io/hw3-sdd/v2/) |
| 3. Change Request Analysis | [docs/a4/analysis.md](docs/a4/analysis.md) |
| 4. Quality Requirement and Evidence | Quality requirement: [docs/a4/quality-requirement.md](docs/a4/quality-requirement.md)<br>Living spec (Dylan): [evidence](docs/a4/evidence-living.md), [session logs](docs/a4/session-logs-living/), [check scripts and outputs](docs/a4/living-checks/)<br>Discarded spec (Ashley): [evidence](docs/a4/evidence-discarded.md), [session logs](docs/a4/session-logs-discarded/), [check scripts and outputs](docs/a4/baseline/) |
| 5. Traceability Matrix | [docs/traceability.md](docs/traceability.md) (A4 rows and the change request column) |
| 6. Learning Log | [docs/a4/learning-log-a4.md](docs/a4/learning-log-a4.md) |

## Running the prototype locally

Serve `frontend/` with any static server, for example `cd frontend` then `python -m http.server 8000`,
and open http://localhost:8000. Use the Role selector at the top to switch between student, instructor
and integrity office. Data is mock data saved in the browser (clear site data to reset).

Tests: `cd frontend` then `node --test`.

## Repository layout

| Path | Contents |
|---|---|
| `frontend/` | Prototype source code and tests |
| `specs/` | Spec Kit artifacts (spec, plan, tasks) |
| `docs/goal-model.md` | Merged goal model, sprint scope and decisions |
| `docs/goal_model_v2.py` | Goal model source, Version 2 (goalmodeling framework; V1 is at the v1 tag) |
| `docs/initial-spec.md` | Initial specification given to Spec Kit |
| `docs/traceability.md` | Requirements traceability matrix and V1 evaluation |
| `docs/learning-log.md` | Requirements analysis and reflection |
| `hw2/` | Each member's original HW2 goal models and interview transcripts |
| `a4-kit/` | Assignment 4 starter kit (setup script and templates) |
| `docs/a4/` | Assignment 4 analysis, quality requirement, evidence, check scripts, session logs and learning log |

## What changed from V1 to V2

V2 is an edit of the V1 code, not a rewrite. The changes come from the V1 evaluation
([docs/traceability.md](docs/traceability.md)) and are listed in
[research.md](specs/002-fair-exam-prototype-v2/research.md). V1 stays at `/v1/` and V2 is at `/v2/`;
they keep their data under different browser storage keys, so both can be opened side by side.

| Change | V1 | V2 |
|---|---|---|
| Flags (V1-1, REQ-12) | One flag per signal | One flag per student per exam that collects all signals; a "New signals" mark shows when a signal is added to a flag that is no longer new |
| Help request (V1-2, V1-5, REQ-10, REQ-11) | No reason; fixed "help request" label | The student picks or types a reason; the questions are hidden while help is open; the reason is recorded with the pause |
| Fast answer (V1-3, REQ-08) | Flagged even after a connection loss | Not flagged after a connection loss or a help request; only Submit counts |
| Same incorrect answer (REQ-09) | Group of 3 or more | Any shared incorrect answer forms a group (2 or more); what makes it suspicious is still open (V1-4, Alan) |
| Referral document (REQ-18) | One signal as evidence | Every signal in the flag is listed |

## Roles and Responsibilities

### Assignment 4

| Member | Mode | Contributions |
|---|---|---|
| Dylan Huang | Living spec | Set up the A4 kit. Wrote the change request analysis, comparison and ranking (Steps 1 and 2) and checked each request against V2. Fixed the screen reader assumption in the quality requirement for Windows. Ran the living mode on `a4-living-dylan40907`, ran the checks (group script, keyboard check, V2 regression walk, NVDA with Chrome on Windows) and wrote `evidence-living.md`. Fixed the V3 deployment's storage key so V2 and V3 keep separate data, and added the A4 softgoals (G-119 to G-122) and conflict C8 to the goal model. Wrote this README section, learning log sections 1 and 4, his own part of section 3 and his section 5 answers. |
| Ashley Qian | Discarded spec | Wrote the quality requirement and the V2 baseline measurement script (Step 3). Ran the discarded mode on `a4-discarded-ashley`, ran the checks (group script, shortcut check, regression walk, VoiceOver on macOS) and wrote `evidence-discarded.md`. Deployed Prototype V3, extended the traceability matrix with the A4 rows and the change request column, and wrote learning log section 2, her own part of section 3 and her section 5 answers. |

Both members compared the branches and chose the branch for V3 together.

### Assignment 3

| Member | Contributions |
|---|---|
| Dylan Huang | Set up the repo and Spec Kit. Updated the goal model file and wrote the scope justification and initial spec. Ran Spec Kit for V1, deployed it and evaluated it. Built the traceability matrix. Wrote learning log section 2 and his reflection answers. |
| Ashley Qian | Merged the two goal models and wrote the sprint requirements, overlaps and conflicts. Updated the goal model and spec for V2 from the V1 findings, ran Spec Kit for V2 and deployed it. Added the V2 traceability. Wrote learning log sections 1 and 3 and her reflection answers. |
