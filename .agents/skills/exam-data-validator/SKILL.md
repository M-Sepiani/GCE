---
name: exam-data-validator
description: Validate structured exam datasets for schema, IDs, options, answers, provenance, and source references.
---
# Exam Data Validator

Use deterministic checks for JSON syntax and schema, unique IDs, configured section counts, nonempty prompts, option sets, answer references, provenance, and source references. Undetermined answers must be JSON `null`. Report each issue with a record ID and field. Never mutate source material or silently repair data.
