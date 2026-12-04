# Learning Log, Assignment 4

## 1. Change Impact and Prioritization

Our packet had four requests. Alan sent CR-1 about the referral document and CR-3 about signals and pauses on the flag. Jordan sent CR-2 about using the help request with a keyboard and screen reader and Okoye sent CR-4 about personal help reasons in referral documents. For each one we found the softgoal it hurts and the obstacle that gets in the way. Then we rated likelihood and criticality and classified it using a quote from the V2 spec. Before rating anything, we tried to reproduce every request on V2 instead of just going off the wording.

That changed how we saw two of them. CR-1 sounds like a defect since Alan says the document showed things he hadn't seen. However V2 freezes the document once it's created and FR-012 already says it isn't changed. The actual problem is that a signal that comes in after the instructor's review but before the referral would go in without them seeing it. The spec never says the instructor confirms the content so we called it a change of intent. CR-3 was the opposite since FR-012 already says the flag shows pauses as context and V2 does that. Alan just wants it shown in a different way so it's a change of approach and it couldn't be our pick.

CR-2 was the easiest to reproduce. When we used only the keyboard on V2 focus actually dropped to the page body after Request help and again after Close help and nothing told you the timer paused. We rated it High likelihood and Major criticality because knowing the timer stopped is the whole point of G-53 and a screen reader user gets no confirmation at all. The spec has no accessibility requirement so we called it a change of intent.

We ranked CR-2 first and CR-1 second. CR-4 came third and CR-3 came last. CR-2 was High and Major and it only touches the student view. It doesn't depend on another request and WCAG gave us a clear way to measure it. CR-4 was also High and Major but we couldn't write a testable requirement until Okoye tells us which pauses matter to a case. It also depends on CR-1 and conflicts with CR-3 since CR-3 wants more pause context and CR-4 wants less personal info going to the office. We kept that conflict in the goal model as C8 and didn't build either side of it.

We didn't really have a disagreement. With only two of us it was easy to agree and once we reproduced the requests on V2 the ranking was pretty clear. The call we thought about the most was whether CR-2 is Major or Minor since V2's timer does pause. We went with Major because Jordan can't tell that it paused and that confirmation is the whole point of the goal.

## 2. Quality Requirement and Acceptance Criteria



## 3. Maintenance Mode Observations

### Dylan Huang, living spec

I used living mode on `a4-living-dylan40907`. Our repo had two spec folders from A3, one for V1 (001) and one for V2 (002). So first I had the agent merge them into one spec and stop so I could review it. After that it updated the spec for CR-2 and I reviewed the diff before it did the plan and tasks and code. My full evidence is in `evidence-living.md`.

The first problem came up during the merge in the specify stage. The 002 research and data model and contracts just said "same as V1 except" and pointed to 001. Once 001 was deleted they were incomplete and some links in the README and traceability broke too. The agent reported this itself at the first stop. I counted it as a maintenance issue since the content was right and it just depended on a file the mode deleted. I told it to rewrite them as full documents and point the old links at the `v1` tag.

While merging, the agent also found two things V2 does that neither spec said. Finish asks you to confirm and a typed help reason wins over a picked one. This is a requirements issue because the behavior was never specified, so I had it add both to the spec. I think this only came up because merging made the agent read both specs against the code.

Another specify problem was the spec's source line. It said the goal model wins if the two disagree but the new rules FR-024 to FR-027 come from the change request and aren't in the goal model. The agent asked if it should add them to the goal model. I said no and had it fix the source line instead so I counted it as a maintenance issue. I only caught this because I reviewed the spec before any code got written.

The biggest problem was a Shift+Tab bug that I found in the validate stage. The spec said focus goes back to the answer field or Submit button that last had focus. If you Shift+Tab up from question 2 or 3 to the help controls you pass question 1 so closing help put you on question 1. The code did exactly what the spec said and the agent's own tests passed. I found it with the group's measure script which showed question 1 in all 15 tries and my keyboard check confirmed it. I counted it as a requirements issue because the spec defined "the question I was on" wrong. I had the agent fix the spec wording first and then the code. While fixing it the agent found one more case where you Tab forward and then Shift+Tab back and it added a rule for that too. After that all 8 of my keyboard cases went back to the right question.

For the screen reader check, our quality requirement says VoiceOver on macOS but I only have a Windows laptop. So I used NVDA with Chrome on Windows which the assumption row allows and I noted it in my evidence. From question 2 I opened and closed help 5 times without any extra key presses. When help opened NVDA read "Timer paused. Your help request is open." and then the close button. When it closed it read "Timer running." before the question which is what we wanted and it never read the countdown out loud. All 5 tries passed. I also noticed a V2 bug during this check which is an implementation defect. When another window took focus the exam counted it as a page leave and redrew the page, so focus dropped to the page body. That isn't part of CR-2 so I just recorded it.

The fresh session probe got 4 of 5 right and 1 partly right. It found the targets and all the older help request rules in the one spec. However, it couldn't say why the targets are 1 second and 3 key presses or what trade-off we accepted because that's only in `quality-requirement.md` which the agent never sees. It also found files that disagree which are maintenance issues. The spec says VoiceOver on macOS but the tasks and traceability say NVDA on Windows. Also `initial-spec.md` still describes the help request the V1 way which was already wrong in V2 and the merge didn't catch it.

Overall I stepped in 9 times. Four times I gave it things from files it couldn't see like the quality requirement and the hooks our measure script uses. Twice it was my own measurements, which were the Shift+Tab bug and the NVDA result. Twice it was my own judgment and once it came from the L7 accessibility lecture where I told it the shortcut needs a modifier key so it doesn't clash with screen reader keys (WCAG 2.1.4). The agent never caught the Shift+Tab bug by itself.

Living mode kept the old rules. Every earlier help request rule is in the one spec and all 16 V2 requirements that were fully satisfied still pass. It lost the history since the reasons behind V1 and V2 decisions are now only in git and the `v1` tag, and it never had the reasons behind our targets in the first place. It left the screen reader choice in contradiction and it carried over the old `initial-spec.md` one too. I didn't see much duplication because the merge replaced the "same as V1 except" docs with full ones.

### Ashley Qian, discarded spec



## 4. Mode Comparison

| Measure | Living spec (Dylan) | Accumulated changes | Discarded spec (Ashley) |
| --- | --- | --- | --- |
| Acceptance criteria met | 4 of 4 (AC-1 checked with NVDA on Windows, not VoiceOver) | Not tried | 2 of 4 fully. AC-1 only meets the minimum ("Timer running" read twice and after the question). AC-4 fails with Shift+Tab from questions 2 and 3 |
| Regressions found | 0 of 16 V2 requirements | Not tried | 0 of 16 V2 requirements |
| Interventions, by knowledge source | 9: 4 files the agent couldn't see, 2 own measurements, 2 own judgment, 1 own memory (WCAG lecture) | Not tried | 2: 1 own memory, 1 file the agent couldn't see (the handout) |
| Maintenance issues found | 7 | Not tried | 3 |
| Probe answers correct, out of 5 | 4 (1 partly) | Not tried | 3 (2 partly) |
| Time spent | About 2 h 45 min with checks. Agent about 22 min, probe about 1 min | Not tried | Agent 24 min, checks 14 min, probe 7 min |

We tried living and discarded because they are the two opposite ends and we only have two team members. Living keeps one spec up to date and discarded starts fresh so comparing them shows the biggest difference. Accumulated is in between so we skipped it.

We ended up picking the living branch for V3. It meets all four criteria and the discarded branch misses two. On the discarded branch, closing help after using Shift+Tab goes back to question 1 and "Timer running" is read twice and after the question. Living also has 122 passing tests compared to 108 and its fresh session found every older help request rule in one spec. The discarded session missed two of them (no length limit and pauses shown to the instructor) because the old spec was gone. The discarded branch did have two things going for it though. Ashley tested with VoiceOver on macOS like our quality requirement says while Dylan used NVDA on Windows and she also added Escape to jump from the help reasons back to the question.

However, we don't think this means living mode is clearly the best. Each mode was tried once by a different person and a lot of the gap comes from us and not the mode. The Shift+Tab bug showed up on both branches and it actually came from our own quality requirement. It says focus returns to "the question the student was last working on before asking for help". Both agents took that as the last field that had focus, and if you Shift+Tab up that would be question 1. Dylan saw it as a requirements issue and had the agent fix the spec and the code. Ashley saw it as the agent following our wording too literally and left it as is. So that difference comes from our own judgment and not the mode. It's the same with interventions since Dylan stopped the agent after every step to review, so he had 9 and Ashley had 2. The double "Timer running" also comes from how her agent built the message, which could come out different on another run.

The differences we do put on the mode are about the spec. Living kept the old rules and made the agent check both old specs against the code, which found two behaviors nobody had specified. However, it cost more up front since the merge broke links and docs that had to be rewritten. Discarded was faster to start and its spec was small and only about this change. The downside is that the old rules only lived in code comments and tests, and its new files already disagree with each other. Both modes lost the reasons behind our targets since those are only in `quality-requirement.md`.

## 5. Reflection

**Which decisions in this assignment required human judgment rather than the agent's judgment?**

Dylan: Picking CR-2 and turning Jordan's words into numbers was all us and the agent never saw the packet or our analysis. During the run the biggest one was the Shift+Tab bug. The code matched the spec and the tests passed so it took my own measurement to see that the spec itself was wrong. I also had to decide smaller things it asked about like if moving focus for mouse users breaks "mouse flow unchanged" and whether the new rules belong in the goal model.

Ashley:

**On each branch, where would a new teammate, or a new agent session, find the truth about how the system is supposed to behave?**

Dylan: On the living branch it's one file, `specs/002-fair-exam-prototype-v2/spec.md`, which has everything from V1, V2 and CR-2. On the discarded branch the new spec only covers CR-2 so the older rules are only in the code and the tests and the `v2` tag. On both the reasons for our targets are only in `docs/a4/quality-requirement.md` on main.

Ashley:

**What will the next change request cost under each mode? What will the tenth change request cost?**

Dylan: For living, the merge was the expensive part and that's already done. The next change would just be editing one spec and reviewing the diff. By the tenth change the spec would be long and stale lines would pile up like the VoiceOver one unless someone reviews it every time. For discarded, the next change would be cheap to start but each one would lose more. By the tenth change the truth would be spread over code comments and a bunch of small specs and the agent would have to rebuild the rules like it did in probe question 4.

Ashley:

**Under what project conditions would the group choose each mode?**

Dylan: We would choose living for a product that keeps changing and has someone who actually reviews the spec and choose discarded for a quick prototype or a small change that doesn't touch older rules. We didn't have a group member to try accumulated, but I'd assume we'd use it when you need a record of every change by itself like for an audit.

Ashley:

**What evidence from your work would the group show management to argue for or against adopting a single mode across the company?**

Dylan: We would show the probe results since they show what a new person or agent can actually find on each branch. Also would show the Shift+Tab bug since it got into both branches and only measuring caught it so no mode replaces actual checking. However, we only ran each mode once with different people so I'd say this isn't enough to force one mode on everyone.

Ashley:
