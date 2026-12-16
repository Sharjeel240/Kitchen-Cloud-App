# REST API

Base URL during local development: `http://localhost:5000/api`. Requests and responses use JSON unless noted. The Flask server enables CORS for local frontend development.

## Shared values

- Outlets: `Madhapur Kitchen`, `Gachibowli Kitchen`, `Kondapur Kitchen`, `Banjara Hills Kitchen`
- Equipment: `Chiller / Freezer`, `Gas / Exhaust`, `POS / Billing`, `Plumbing / Electrical`
- Priority: `Critical`, `High`, `Standard` (calculated by the API)
- Status: `Open`, `Technician Assigned`, `In Progress`, `Resolved`
- Public ticket code: `KP-<id>`

Ticket objects include database fields plus:

| Field | Description |
| --- | --- |
| `ticket_code` | Formatted public reference such as `KP-101` |
| `sla_state` | `SLA BREACHED`, `ESCALATING SOON`, `ON TRACK`, or `RESOLVED` |
| `time_remaining_seconds` | Signed seconds until the deadline; zero for resolved tickets |

Datetime values are ISO-8601 strings. SLA is calculated when the API serializes a ticket; clients should not persist a computed SLA state.

## `GET /api/health`

Returns `{"status":"ok"}` when the application is responding.

## `GET /api/tickets`

Optional query parameters:

- `status`: one of the supported statuses, or `All`.
- `outlet`: one of the supported outlet names, or `All`.

Returns a JSON object with `tickets` and `summary`. A new or reset demo database contains eight fixtures (`KP-101`–`KP-108`). Tickets are ordered by urgency, and summary counts remain global when filters are supplied.

Example (abbreviated; the fresh demo set contains eight tickets):

```json
{
  "tickets": [
    {
      "ticket_code": "KP-101",
      "outlet_name": "Gachibowli Kitchen",
      "equipment_category": "Chiller / Freezer",
      "priority": "Critical",
      "status": "Open",
      "sla_state": "SLA BREACHED"
    }
  ],
  "summary": {
    "open_count": 6,
    "breached_count": 1,
    "escalating_count": 2,
    "resolved_count": 2
  }
}
```

`open_count` means all non-resolved tickets, including assigned and in-progress tickets. An invalid filter returns HTTP 400 with an `error` message.

In local PowerShell, inspect the sample set with `$demo = Invoke-RestMethod -Uri "http://localhost:5000/api/tickets"`. For a fresh/reset dataset, `$demo.tickets.Count` is `8`; the summary has 6 open, 1 breached, 2 escalating, and 2 resolved.

## `POST /api/tickets`

Required JSON body:

```json
{
  "outlet_name": "Madhapur Kitchen",
  "equipment_category": "Gas / Exhaust",
  "issue_summary": "Exhaust fan is rattling during service",
  "reported_by": "Ananya Rao"
}
```

The server validates the values, sets status to `Open`, calculates priority and deadline from the equipment category, and creates the initial audit entry. Supplied `priority`, `status`, or `sla_deadline` values are not accepted as overrides. Success returns the created ticket with HTTP 201; invalid input returns HTTP 400.

## `PATCH /api/tickets/:id`

Provide one or more fields:

```json
{
  "status": "Technician Assigned",
  "assigned_vendor": "CoolTech Refrigeration",
  "note": "Dispatch confirmed for the afternoon."
}
```

Status and vendor are optional. Set `assigned_vendor` to `null` or an empty string to clear it. A status, vendor, or note change creates an audit entry; vendor-only changes retain the current status in both status fields. The updated ticket is returned. Unknown tickets return HTTP 404; invalid values return HTTP 400.

## `GET /api/tickets/:id/logs`

Returns the ticket's audit entries in ascending chronological order. Each entry contains `id`, `ticket_id`, nullable `status_from`, `status_to`, nullable `note`, and `updated_at`. Unknown tickets return HTTP 404.

## `POST /api/reset-demo`

Deletes existing ticket and log rows, then creates the eight demo tickets and their initial/history logs with deadlines relative to the reset time. Returns a confirmation message and the new ticket objects. This endpoint is destructive and must only be used for demo data.
