# 029: An artist's name is not a time word

**Decision.** The "no time words" check on a public description now skips a word like "Yesterday" when it sits inside a multi-word artist name taken from that show's own tracklist.

**Why this came up.** The December 4, 2026 show was the Stones Throw 30th anniversary special. It opened with Yesterday's New Quintet, one of Madlib's aliases. Every draft the agent wrote named that band, and code refused every one for containing "Yesterday", the same way it would refuse "out today". The second refusal on the same show was separate: the agent learned from its research that Madlib is behind four acts in the tracklist (Yesterday's New Quintet, Jaylib, Madvillain, Quasimoto) and put "Madlib" in the title, though no track credits him by that name. Nothing could be published until both stopped. What was at stake: a show stuck unpublished, and the temptation to loosen a rule that exists to keep stale phrases like "out today" off Mixcloud forever.

**Options.**
1. *Leave the rule alone and tell the agent to avoid such names.* No code risk, but the agent cannot name the act that opens the show, and the same wall returns for any artist with "Today" or "Tomorrow" in the name.
2. *Skip time words inside tracklist artist names (chosen).* A small amount of new code in a safety check. The cost is a narrow gap, described below.
3. *Let Tarik override the check by hand.* Flexible, but it puts a human "ignore the safety rule" button next to publishing, which is the kind of button that gets pressed too often.

For the title, we kept the rule (title artists must be credited in the tracklist) and made the instruction to the agent explicit: copy names from the artist credits, never the person behind an alias.

**What we chose and why.** Option 2, plus the clearer title instruction. Claude proposed it; Tarik to confirm. The exemption is tied to data the show already owns (its tracklist), needs two or more words, and blanks only the name itself, so "Yesterday's New Quintet, out today" is still refused.

**What we gave up.** A multi-word artist name that is itself a time phrase (an act literally called "Out Today") would let that exact phrase through. We also still refuse a song title containing a time word, and a one-word artist named "Tomorrow"; those will need a human edit if they ever come up. And the title cannot say "Madlib" on a show built around him unless a track credits him.

**How we'll know if this was right.** The December 4 package drafts without a refusal. Over the next ten shows, no description reaches review with a real time-relative phrase in it, and no draft is refused for a word inside an artist's name.

**What actually happened.**

