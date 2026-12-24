# CCBarUp

A Claude Code plugin that shows how much of your Claude plan you have used, on one line under the prompt.

```
5h ━━━━━━━━━━ 42% · 2h 10m   Week ━━━━━━━━━━ 96% · 3d 4h
```

- **5h** and **Week** are the 5-hour and weekly plan limits.
- The bar is white where the limit is unused and light blue where it is used. Past 60% of the bar the blue blends into red.
- The percentage is how much is used. The time is how long until that limit resets.
- In a narrow window the reset times are left out, then the bars get shorter.

The figures come from Claude Code itself, so there is no login, API key or network request. They update when Claude replies, and the countdown every 30 seconds.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install ccbarup --marketplace abinesha312/CCBarUp
```

Answer `y` to add the marketplace, then choose a scope (user scope covers all your sessions).

From a shell:

```
claude plugin install ccbarup --marketplace abinesha312/CCBarUp
```

## Requirements

- Claude Code with hooks modules (built and tested on 2.1.357), in a terminal. The desktop app and editors don't draw this line.
- A Claude subscription. Nothing shows until Claude Code has a usage reading, usually after the first reply.

## Development

```
claude --plugin-dir .          # run it from this folder
claude plugin test .           # tests
claude plugin validate .       # manifest and hooks check
```

`hooks/bar.ts` holds the colors and text, `hooks/register.tsx` reads the usage and draws the line.
