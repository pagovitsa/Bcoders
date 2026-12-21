"""Reproduce the R11 estimates in EUR before VAT. No calls to providers."""

import json
from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path

root = Path(__file__).parent
rates = json.loads((root / "rate.json").read_text())
h, s = rates["hetzner"], rates["scaleway"]
month, hours = rates["month_hours"], rates["active_hours"]
small, large = rates["small_disk_gb"], rates["large_disk_gb"]
base_disk = 3 * small + large


def eur(value):
    return str(value.quantize(D("0.01"), rounding=ROUND_HALF_UP))


def hetzner(size, billed_hours):
    plan = h[size]
    hourly = D(plan["hour_with_ip"]) - D(h["ipv4_hour"])
    cap = D(plan["cap_with_ip"]) - D(h["ipv4_cap"])
    return min(billed_hours * hourly, cap)


def scaleway(size, disk_gb, billed_hours):
    return billed_hours * (D(s[size]["hour"]) + disk_gb * D(s["block_5k_gb_hour"]))


def scenario(base, active, warm, n):
    return {
        "remote_active": eur(base + n * active),
        "remote_month": eur(base + n * warm),
        "remote_active_plus_one_warm": eur(base + n * active + warm),
        "hybrid_one_local_active_cloud_only": eur(base + (n - 1) * active),
        "two_light_tasks_per_vm_active": eur(base + ((n + 1) // 2) * active),
    }


h_ip = min(month * D(h["ipv4_hour"]), D(h["ipv4_cap"]))
h_base = 3 * hetzner("small", month) + hetzner("large", month) + h_ip
s_base = 3 * scaleway("small", small, month) + scaleway("large", large, month) + month * D(s["ipv4_hour"])
h_active, h_warm = (hetzner("large", t) for t in (hours, month))
s_active, s_warm = (scaleway("worker", large, t) for t in (hours, month))
assert 0 < hours <= month and all(x > 0 for x in (h_base, s_base, h_active, s_active))
assert hetzner("large", 1) < h_warm <= month * hetzner("large", 1)

result = {
    "unit": "EUR/month excluding VAT, model, local and ancillary costs",
    "hetzner_base": eur(h_base),
    "scaleway_base": eur(s_base),
    "rows": [],
}
for n in rates["slots"]:
    disk = base_disk + n * large
    result["rows"].append({
        "concurrent_tasks": n,
        "worker_vcpu": 4 * n,
        "worker_ram_gb": 8 * n,
        "remote_disk_gb": disk,
        "hetzner": scenario(h_base, h_active, h_warm, n),
        "hetzner_over_one_network_limit": n + 4 > h["resources_per_network"],
        "scaleway": scenario(s_base, s_active, s_warm, n),
        "scaleway_above_default": {
            tier: [key for key, needed in (("workers", n), ("block_gb", disk)) if needed > quota[key]]
            for tier, quota in s["default_quotas"].items()
        },
    })

print(json.dumps(result, indent=2))
