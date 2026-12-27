# Dellivery NDR Rescue — discovery note

## Users and current process

**Primary users:** COD customers whose first delivery attempt failed; Dellivery's delivery-ops agents who currently call them manually; brand operations teams who bear return-to-origin (RTO) costs and need delivery outcomes reflected in the transport management system (TMS).

**Today:** a courier records a non-delivery report (NDR), usually with a reason such as unreachable, wrong address, not ordered, or refused. Ops agents identify the customer, call, negotiate a new delivery attempt or clarify the address, then update the TMS. Follow-up is inconsistent and the outcome trail is fragmented. Customers may not answer unknown calls or may prefer Hindi, Hinglish, or Tamil.

## Outcomes and measures

The client brief's pilot goals are to reduce the pilot brand's RTO rate from 31% to below 24%, achieve over 70% successful re-attempts, and resolve contacted cases in under two hours median. Reach out within 30 minutes of an NDR when the event timestamp is available.

Track weekly by brand, NDR reason, and language:

- **RTO rate:** shipments returned to seller / COD shipments reaching an NDR.
- **Re-attempt success:** delivered re-attempts / scheduled re-attempts.
- **Contacted:** eligible NDRs with at least one outbound message / eligible NDRs.
- **Rescued rate:** shipments resolved without RTO / contacted shipments.
- **Time to resolve:** median NDR-to-recorded-outcome time; report both all outcomes and rescued outcomes.
- **Guardrails:** opt-out rate, human takeover rate, failed/duplicate TMS writes, and customer complaints.

Use the brand's preceding four weeks as baseline; compare pilot and holdout cohorts where volume permits. Do not attribute an RTO reduction to the agent without controlling for brand, reason, geography, and delivery capacity.

## Five-day pilot scope

1. Read NDRs through paginated TMS polling; prioritize customers soon after failure.
2. Start a WhatsApp-style web conversation in English, Hindi, Hinglish, or Tamil, tailored to the failure reason.
3. Support re-attempt date/slot (today through three days, excluding Sunday), corrected address with pincode serviceability and landmark, prepaid conversion, refusal/RTO confirmation, and STOP opt-out.
4. Confirm only after the corresponding TMS write succeeds. Keep an auditable shipment timeline and an ops view with filters, conversation history, takeover, and basic metrics.
5. Send at most one reminder when there has been no customer reply; route ambiguous or failed actions to an agent.

**Out of scope:** autonomous refunds/discounts, changing catalog or payment authorization, free-form address guessing, production WhatsApp template approval/provider setup, voice calls, and fully automated RTO reversal. A customer refusal or abuse closes the agent conversation; abuse does not trigger a TMS outcome.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| TMS timeouts, 429s, or lost write responses | Respect the 30-request/minute key limit, paginate, back off, and reuse a stable idempotency key for each logical write. Never tell a customer an action succeeded before the write succeeds. |
| Incorrect or unsupported address/slot | Validate 6-digit pincode serviceability; require a landmark; enforce the TMS delivery window and non-Sunday slots; offer human takeover on uncertainty. |
| Language mismatch, abusive or off-topic messages | Detect script/phrases, keep localized prompts short, redirect once, and close politely on abuse. Human review remains available. |
| Privacy, consent, or inappropriate promises | Do not send PII to an LLM (the pilot uses deterministic intent handling); mask common identifiers in logs; honor STOP through TMS; never promise refunds, discounts, or delivery guarantees. |
| Poor measurement or channel bias | Record outcomes and timestamps; separate contact, resolution, rescue, and successful delivery; compare by reason/language against a baseline or holdout. |
| Prototype durability | The pilot server holds conversations and timeline in memory. Before a production rollout, add durable encrypted storage, authenticated ops access, retention controls, monitoring, and a managed WhatsApp provider. |
