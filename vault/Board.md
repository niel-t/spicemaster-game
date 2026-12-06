# Task board
Needs the **Dataview** plugin.

## Needs my review
```dataview
TABLE owner, priority FROM "vault/tasks" WHERE status = "review"
```
## In progress
```dataview
TABLE owner, priority FROM "vault/tasks" WHERE status = "in-progress"
```
## Blocked
```dataview
TABLE owner FROM "vault/tasks" WHERE status = "blocked"
```
## To do
```dataview
TABLE owner, priority FROM "vault/tasks" WHERE status = "todo" AND file.name != "_template"
```
