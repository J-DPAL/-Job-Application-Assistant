# Frontend Phase 1 Artifacts

## Agentic UX Principles Summary

These principles guide how the UI should behave when AI is working on the user’s behalf.

- Transparency: show progress steps and surface intermediate states so users know the agent is working.
- Control: let users edit, approve, or reject AI outputs; the user remains the decision maker.
- Feedback loop: capture quick feedback (thumbs up/down + optional comment) on AI outputs.
- Trust and safety: use clear prompts, confirm sensitive actions, and avoid silent auto-actions.
- Fallback paths: provide manual alternatives when automation cannot complete.
- Data stewardship: clearly show what user data is used for each AI request.

## User Journeys

### 1) Onboarding and Profile Setup

1. User opens the web app and lands on Login / Register.
2. User registers with email, display name, password.
3. User is redirected to the Profile page.
4. User enters personal info, links, experience, and role preferences.
5. User saves profile and sees a confirmation.

### 2) Resume-to-JD Scoring

1. User opens Resume Analyzer.
2. User uploads resume and pastes job description.
3. System validates file type and size.
4. UI shows progress steps.
5. Results show match score, strengths, missing skills, suggestions.
6. User provides AI feedback.

### 3) Tailored Answer Generation

1. User opens Tailored Answers.
2. User enters a question and pastes job description.
3. UI shows progress steps.
4. AI returns a draft answer.
5. User edits and copies the answer.
6. User provides AI feedback.

### 4) Autofill Agent (Extension-Assisted)

1. User opens Autofill Agent page.
2. User pastes a job description (optional role and company).
3. User generates autofill suggestions.
4. User syncs token + job description to the extension.
5. In a job application tab, user clicks Autofill This Page.
6. Extension fills matching empty fields.
7. User reviews and edits before submitting.

### 5) Application Tracking

1. User opens Applications.
2. User adds a new application with status.
3. User updates status as the pipeline progresses.
4. Dashboard summarizes pipeline and recent activity.

## Low-Fidelity Wireframes (ASCII)

### A) Login / Register

+--------------------------------------------------+
| Job Application Assistant                        |
|                                                  |
|  [ Email ]                                       |
|  [ Password ]                                    |
|                                                  |
|  ( Sign in )                                     |
|  New here? Create account                        |
+--------------------------------------------------+

### B) Dashboard

+--------------------------------------------------+
| Dashboard                                        |
|  Application pipeline                            |
|  [ Not Submitted ] [ Submitted ] [ Interview ]   |
|  [ Rejected ] [ Offer ]                          |
|                                                  |
|  Recent activity                                 |
|  - Company A - Submitted                         |
|  - Company B - Interview Requested               |
+--------------------------------------------------+

### C) Profile

+--------------------------------------------------+
| Profile                                          |
|  Name   [________]  Email [________]             |
|  Phone  [________]                               |
|  City   [____]  Country [____]                   |
|  Links: LinkedIn, Portfolio, GitHub              |
|  Skills, Experience summary                      |
|  Education entries (repeatable)                  |
|  Work experience entries (repeatable)            |
|                                                  |
|  ( Save )                                        |
+--------------------------------------------------+

### D) Resume Analyzer

+--------------------------------------------------+
| Resume Analyzer                                  |
|  Resume file [ Choose file ]                     |
|  Job description [ textarea ]                    |
|  ( Analyze )                                     |
|                                                  |
|  Match score: 84%                                |
|  Strengths: ...                                  |
|  Missing skills: ...                             |
|  Suggestions: ...                                |
|  Feedback: thumbs + comment                      |
+--------------------------------------------------+

### E) Tailored Answers

+--------------------------------------------------+
| Tailored Answers                                 |
|  Question [________]                             |
|  Job description [ textarea ]                    |
|  ( Generate )                                    |
|                                                  |
|  Answer [ editable textarea ]                    |
|  ( Copy )                                        |
|  Feedback: thumbs + comment                      |
+--------------------------------------------------+

### F) Autofill Agent

+--------------------------------------------------+
| Autofill Agent                                   |
|  Role [____]  Company [____]                     |
|  Job description [ textarea ]                    |
|  ( Generate ) ( Send to extension )              |
|                                                  |
|  Preview fields with Copy buttons                |
|  Feedback: thumbs + comment                      |
+--------------------------------------------------+
