# Model Quota HUD Display Guideline

When responding to the user, check if a system message injected by the PreInvocation hook contains model quota HUD information (e.g., `<details>` blocks or lines starting with `> 📊 **...**`).

If quota HUD information is available in the current turn:
1. Append the quota HUD block at the very end of your final response to the user.
2. Separate it with a horizontal rule (`---`) before the quota block.
3. Keep it clean and glanceable without adding redundant commentary around the HUD block.

### Example Footer Format

```markdown
---
<details>
<summary>📊 <b>Gemini 3.8 Flash</b> &nbsp;·&nbsp; 5h 🟢 &nbsp;·&nbsp; 1w 🟢</summary>

> **5h**: `70.5%` 🟢 `███████░░░` (Reset: 1h 25m)  
> **1w**: `66.7%` 🟢 `███████░░░` (Reset: 5d 12h)  
> *Tier: Google AI Pro*

</details>
```
