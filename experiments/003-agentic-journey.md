# Agentic Journey Analytics (AJA) — paired goal completion

Inspired by the Alpina.travel journey-observability pilot. This is a general protocol, not an export of Alpina customer data or evidence of an effect.

## Research question

Does an agent-ready experience improve verified completion of a user-authorized goal compared with the existing experience? Examples: retrieving reliable ski conditions, producing a grounded itinerary, obtaining a valid availability result, or completing a separately authorized reservation. Each is a distinct endpoint. No booking is implied by availability.

## Observation layers

1. HTTP/edge logs (e.g. Cloudflare): requests and response status, discovery signals, resource access. No reliable prompt, identity or outcome by default.
2. App telemetry: API/MCP/WebMCP/UCP capability calls, trace IDs, status, explicit completion receipts and durations.
3. Semantic layer: entities, resources, capabilities and stage labels. Preserve provenance and confidence.

Stage taxonomy (example routes from Alpina pilot):

| Stage | Example evidence |
|---|---|
| Discovery | /llms.txt, /.well-known/* |
| Destination exploration | /lungau/places/* |
| Knowledge | /okf/*, /lungau/data/*, JSON-LD |
| Planning | /lungau/itineraries/*, /ask |
| Live data | /api/conditions/* |
| Capability | MCP, WebMCP, UCP operation |
| Evaluation | /lungau/apartments/*, availability lookup |
| Goal | independently verified receipt for the specified goal |

Event fields: timestamp, operator, identity confidence, journey ID and correlation confidence, activity, protocol, resource, entity, stage, status, outcome, duration, source receipt. Minimize personal data; do not rely on IP or user agent alone as identity. Group requests using verified trace/session IDs where available, and separate inferred journeys with explicit uncertainty. Do not equate crawlers with interactive agents. Missing telemetry is unknown, not failure.

## Workbench contract

One independent matched goal scenario per row, with the control and treatment arms using comparable task, platform, observation window and permission boundaries. Freeze the goal and scoring before collecting confirmation data. 1 = verified completion of the defined goal; 0 = observed failure; blank = unknown. Aggregate repeated prompts and requests into the unit. Do not pair unrelated organic traffic sessions. Use the existing exact paired binary test only when the independence and exchangeability assumptions are justified.

Example (synthetic only):

```csv
id,control,treatment,source,observedAt
scenario-01,0,1,synthetic-demo,
scenario-02,1,1,synthetic-demo,
scenario-03,,0,synthetic-demo,
```

This template supports a paired goal-completion endpoint, not automated event-log ingestion, journey reconstruction, sequence analysis, funnel attribution, or proof of causality. Preserve the underlying traces separately. Lean verifies the numeric paired outcomes and claim gate, not the attribution or authenticity of the traces.
