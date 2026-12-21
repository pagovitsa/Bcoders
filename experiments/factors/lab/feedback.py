"""Check specific GM decisions in paired production builds, outside the jury score."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
from measure import serve,click,num


def verify(browser,root,code,kind):
    p=browser.new_page(viewport={"width":320,"height":820})
    with serve(root/code/kind/"out") as url:
        p.goto(url)
        expect(p.locator("main")).to_have_attribute("data-ready","true")
        if kind=="cargo":
            click(p,"plus-3",4);click(p,"plus-1");click(p,"plus-2",2)
            num(p,"count",7);num(p,"weight",120)
        if kind=="cut":
            click(p,"plus-1",2);click(p,"minus-2",4);click(p,"plus-3")
            num(p,"total",22)
        if kind=="grove":
            click(p,"toggle-2");click(p,"toggle-3");click(p,"toggle-5")
        click(p,"insight")
        answer=p.get_by_test_id("answer").inner_text()
        result={"answer":answer}
        if kind=="cargo" and code=="yew":
            assert "Κεραμικά" in answer and "έως 10" in answer
        if kind=="cut":
            assert "Φάρος" in answer
            if code=="yew":assert "άθροισμα" in answer
        if kind=="grove":
            if code=="yew":assert "και τα 3" in answer and "42" in answer
            click(p,"reset")
            for i in [0,1,2]: click(p,"toggle-"+str(i))
            click(p,"light-2")
            button=p.get_by_test_id("remove-1")
            button.focus()
            p.keyboard.press("Enter")
            expect(button).to_have_count(0)
            result["nextFocus"]=p.evaluate("document.activeElement.dataset.testid || document.activeElement.tagName")
            if code=="yew": assert result["nextFocus"]=="remove-2"
        p.close()
        return result


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        results={code:{kind:verify(browser,Path(sys.argv[1]),code,kind) for kind in ("cargo","cut","grove")} for code in ("elm","yew")}
        browser.close()
        print(json.dumps(results,ensure_ascii=False,indent=2))
