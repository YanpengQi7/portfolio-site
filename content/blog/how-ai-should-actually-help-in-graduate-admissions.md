---
title: How AI Should Actually Help in Graduate Admissions
subtitle: Use it for research, checklists and critique. Do not use it to write the statement or to predict the result.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - AI Product
  - Education
  - Graduate Admissions
featured: false
---

# How AI Should Actually Help in Graduate Admissions

Many AI products for applicants promise to write the statement of purpose. That is the wrong job for them. The applicant loses their own voice, and some schools forbid it.

The Cornell Graduate School, for example, does not allow applicants to use AI to [generate an outline, draft, or write all or a significant portion of the statement of purpose](https://gradschool.cornell.edu/admissions/application-steps/important-application-policies/use-of-generative-ai-in-graduate-admissions-applications/). It allows brainstorming and grammar checks, and it requires applicants to disclose any use of generative AI. Rules differ between schools, so check each one before you use a tool.

There is still a lot that AI can do. An application involves much reading, comparing and checking. This post lists the useful jobs, the ones to avoid, and what a product built around that would look like.

## Where AI can help

**Program research.** For every program, an applicant needs the same facts: required tests, deadline, fee, number of recommendations, page limit, writing sample. A model can read an admissions page and fill in that table. Check every field against the page before you rely on it. A wrong deadline cannot be repaired later.

**Faculty fit.** Do not ask a model to name professors from memory. Give it the faculty list from the department's website and a summary of your own interests. Ask it to rank the overlap and to quote the evidence for each name. Use the result as a filter. Read at least one recent paper before you mention someone in a statement.

**Critique of a draft that you wrote.** Specific questions work better than "improve this". Where does the draft repeat itself? Which claim in the second paragraph is the weakest? What is the strongest concrete result, and does the introduction use it? You decide what to change and write it yourself. Some schools restrict this too, or ask you to disclose it.

**Checklists.** For each program, keep a list of what is required and what is done. Asking a model to compare the two is simple and useful, because missing documents are easy to overlook across many applications.

## What to avoid

**Writing the statement.** A generated text tends to be general. Specific events and results get replaced by phrases that fit anyone. The reader learns nothing about the applicant.

**Predicting the chance of admission.** A model will answer "what are my chances?" with a number. It does not know the other applicants, the recommendation letters, or what the committee needs that year. The number looks precise and has nothing behind it.

**Recommending faculty or papers without a source.** Language models invent references. A 2023 study found that [55% of the citations from GPT-3.5 and 18% of those from GPT-4 were fabricated](https://pmc.ncbi.nlm.nih.gov/articles/PMC10484980/). Newer models may do better, but an applicant cannot see from the text which reference is real. Every name and paper needs a link to a page that exists.

**Mass emails to professors.** A message that says "I read your work on X" and nothing specific gives a professor no reason to answer.

## What a good product would do

I would build it as three separate jobs:

- **Research.** Search over program pages, faculty pages and recent papers. Every statement has a source. If the source is old, the product says so. Keeping that index current is the hard part, and it is mostly a data problem.
- **Strategy.** Reasoning with visible assumptions. "This program fits your interest in X" comes with the evidence: which faculty members and which papers. No probabilities.
- **Writing.** Critique only. It shows where a draft is vague, repeats itself or lacks evidence. It may point to something in the applicant's own profile that would be stronger evidence. It does not write the paragraph.

The last job could look like this:

```python
def critique_statement_of_purpose(draft: str, profile: dict) -> list[Finding]:
    findings = []
    if not contains_specific_program_reason(draft):
        findings.append(Finding(
            issue="The 'why this program' paragraph is generic.",
            evidence=quote_paragraph(draft, 'program_fit'),
            suggestion="Tie this to a specific faculty member or a specific lab whose work overlaps your stated interests.",
            source_field='profile.research_interests',
        ))
    if not has_concrete_outcome_in_past_work(draft):
        findings.append(Finding(
            issue="Past work is described in capability terms, not outcome terms.",
            evidence=quote_paragraph(draft, 'past_work'),
            suggestion="Pick one project from your profile and add a concrete result, such as a metric, a publication or a deployed system.",
            source_field='profile.projects',
        ))
    return findings
```

Each finding names the problem, quotes the passage, makes a suggestion, and points to a field in the applicant's profile. The applicant can check all four. Nothing in it is new text for the statement.

## What it should refuse

- Writing a complete statement of purpose.
- Giving a number for the chance of admission.
- Naming a faculty member without a source.
- Rewriting an essay so that it sounds smoother and less like the applicant.

These limits should be part of the product, not a line in the terms of use. They keep the applicant within the rules of the schools, and they prevent the mistakes that are hardest to notice.

## Summary

AI can save time on the research and organization around an application, and it can point out weak spots in a draft. The statement and the decisions stay with the applicant. A product should be clear about which of these jobs it does.
