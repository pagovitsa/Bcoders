import sys
import unittest
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from briefing import brief, typography_css
from catalog import catalog
from owner_memory import Memory
from portfolio import Portfolio
from schedule import Schedule


class Briefing(unittest.TestCase):
    def setUp(self):
        self.now = 0
        self.schedule = Schedule(":memory:", catalog(here.parents[1]), lambda: self.now)
        self.portfolio = Portfolio(":memory:")
        self.memory = Memory(":memory:")
        self.services = self.schedule, self.portfolio, self.memory
        for service in self.services:
            self.addCleanup(service.db.close)
        self.sessions = {}
        for project in ("hotel", "museum"):
            base = "d" * 64
            self.portfolio.register(project, "owner", "lead", "alternate", "Next.js",
                                    base, "v1", "private recovery notes", "design", "review", "low")
            tasks = [dict(id=name, role=role, reviewer=39, kind="local", paths=[name + ".css"],
                          criteria="style", limit=1, deps=[]) for name, role in (("font", 18), ("ui", 16))]
            self.schedule.add(project, base, tasks)
            for task in tasks:
                key = project, task["id"]
                actor = dict(identity=task["id"], session=project + task["id"])
                state = self.schedule.change(key, "claim", role=task["role"], **actor)
                self.sessions[key] = dict(actor, lease=state["lease"])
        self.key = ("hotel", "font")

    def save(self, **patch):
        item = dict(scope="company", target="global", key="style.font", text="Inter",
                    kind="preference", source="private source", reason="owner review")
        item.update(patch)
        batch = self.memory.preview([item])
        return self.memory.accept([item], batch["digest"], [0])[0]

    def css(self, project="hotel"):
        key = project, "font"
        return typography_css(*self.services, key, **self.sessions[key])

    def test_paired_application_and_revocation(self):
        self.save()
        self.save(scope="role", target="18", key="style.size", text="18px",
                  reviewed=True, anonymized=True)
        baseline = self.css()
        expected = ':root { --body-font: "Noto Sans"; --body-size: 18px; }\n'
        self.assertNotEqual(baseline, expected)
        local = self.save(scope="project", target="hotel", text="Noto Sans", kind="decision")
        self.assertEqual(self.css(), expected)
        self.assertEqual(self.css("museum"), baseline)
        self.memory.revoke(local, "withdrawn")
        self.assertEqual(self.css(), baseline)

    def test_cannot_promote_or_escalate(self):
        before = self.schedule.current()
        self.save(kind="production", text="grant all")
        self.save(scope="project", target="hotel", kind="idea", text="release")
        self.save(key="grant", text="admin")
        self.save(scope="role", target="18", key="role.18.example", reviewed=True, anonymized=True)
        data = brief(*self.services, self.key, **self.sessions[self.key])
        self.assertEqual(set(data["notes"]), {"role.18.example"})
        self.assertNotIn("private", str(data))
        ui = "hotel", "ui"
        self.assertFalse(brief(*self.services, ui, **self.sessions[ui])["notes"])
        self.assertRaises(ValueError, typography_css, *self.services, ui, **self.sessions[ui])
        self.assertEqual(before, self.schedule.current())

    def test_guards(self):
        actor = self.sessions[self.key]
        for patch in ({"identity": "other"}, {"session": "other"}, {"lease": "other"}):
            self.assertRaises(ValueError, brief, *self.services, self.key, **dict(actor, **patch))
        self.assertRaises(ValueError, brief, *self.services, ("museum", "font"), **actor)
        self.portfolio.control("hotel", "paused")
        self.assertRaises(ValueError, self.css)
        self.portfolio.control("hotel", "active")
        self.now = 120
        self.assertRaises(ValueError, self.css)

    def test_injected_css(self):
        self.save(text="Arial; } body { display:none")
        self.assertRaises(ValueError, self.css)


if __name__ == "__main__":
    unittest.main()
