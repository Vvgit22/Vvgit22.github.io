---
title: 'Autonomous Startup Founder Copilot'
summary: 'An autonomous agent that interviews a founder, plays back what it understood, sends a research agent onto the live web to stress-test the idea, delivers an evidence-grounded build-or-iterate verdict, proposes pricing — then writes the landing page, wires up checkout and hands over a launch dashboard. Built at the Arctic Express hackathon in Finland.'
status: live
statusLabel: 'Interactive replay'
period: 'December 2026 (hackathon)'
role: 'Full-stack integration lead'
team: 'Team project — Arctic Express, Finland (200 selected from 1,500+ applicants)'
tags: [Next.js, TypeScript, Claude, autonomous agents, tool use, checkout]
thumbnail: /thumbs/tombola.webp
order: 3
links:
  demo: /tombola/
  video: https://youtu.be/moJtCuQU0a0
---

## Problem

Most startup ideas are never tested against reality before time gets spent
building them. The validation that does happen is usually a vibes check: a
founder asks friends, skims two competitor pages, and prices by guessing.
The interesting question of the hackathon: can an autonomous agent carry a
founder all the way from "I have an idea" to a commercial test — a priced
landing page with real checkout — with every step grounded in evidence
rather than generated plausibility?

## What we built

Tombola — the product we built and presented at the hackathon — is an
autonomous copilot that runs the whole first mile of a startup. It
interviews the founder about seven things — product, customer, business
model, costs, market, goals, stage — asking only for what is still missing,
then plays back what it understood for explicit confirmation. Once
confirmed, it releases a research agent onto the live web: competitor
discovery, public pricing, market-size figures, with coverage requirements —
and returns a build-or-iterate verdict whose justifications cite their
sources. Pricing is proposed by an LLM but checked by deterministic rules
(price floor from unit costs, market price bands), and nothing commercial
happens until the founder clicks: then the agent writes the landing copy,
generates the site, creates test-mode checkout products, and opens a founder
dashboard with the pricing hypothesis, the evidence behind it, and live
sales.

The research loop runs on **Keenable**, the hackathon's live-web agent
platform; checkout is real **Creem** infrastructure in test mode.

## My part

I led the integration: joining the team's parallel lanes — the intake
frontend, the research engine, the site builder — into one working product.
That meant the copilot session backend and its API contracts, wiring the
research pipeline into the interview flow, the pricing-proposal endpoint,
the Lovable builder handoff, and the end-to-end smoke harness that drives a
full run the same way the frontend does.

## About the demo

The interactive demo is a **replay of one real recorded run**, not the live
product. Everything you see — the copilot's questions, the extraction, the
research playback, the verdict, the pricing rationale, the generated
ShiftSwap site and dashboard — is the actual output of that run; only the
waiting is compressed and the founder's answers are pre-written. In the
recorded run, the research playback is the product's bundled sample fixture
(labelled as such in the UI); live research takes several minutes and real
API budget, which is why it is not exposed here. The codebase is private for
now.
