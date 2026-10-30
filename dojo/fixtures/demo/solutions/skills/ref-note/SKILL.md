---
name: ref-note
description: Write a short note on a backlog ticket - its title, a summary and its risks - to .sdd/notes/<id>.md. Use when asked to note a ticket, e.g. "/ref-note T1".
model: opus
---

# Note a ticket

Input: a ticket id such as `T1`.

1. Read `backlog/<id>.md`. If it does not exist, stop and say so.
2. Write `.sdd/notes/<id>.md` in the ticket's language, in this exact format:

   ```
   <line 1 of the ticket, copied as is>

   <what the ticket asks for, at most 5 lines, in your own words>

   ## Risques

   - <a rule, bound or error case of the ticket that is easy to get wrong> (critère : <the acceptance criterion it comes from>)
   - <at least two risks, most likely first>
   ```

3. Every risk names the acceptance criterion it comes from. No generic risk ("bugs", "delays").
4. Print the path of the note.
