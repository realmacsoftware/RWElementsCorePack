import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const pack = "packs/Core.elementsdevpack";
const readJSON = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
const helpLinks = new Map();

for (const group of ["components", "themes"]) {
    for (const name of fs.readdirSync(`${pack}/${group}`)) {
        const path = `${pack}/${group}/${name}/info.json`;
        if (!fs.existsSync(path)) continue;
        const { identifier, helpURL } = readJSON(path);
        helpLinks.set(identifier ?? name, helpURL);
    }
}

test("Core help links use HTTPS and avoid the retired documentation path", () => {
    for (const [id, link] of helpLinks) {
        assert.ok(link, id);
        const url = new URL(link);
        assert.equal(url.protocol, "https:", id);
        assert.ok(!url.pathname.startsWith("/elements-docs/"), id);
    }
});

test("starter projects use each Core component's own help link", () => {
    for (const project of fs.readdirSync(`${pack}/projects`)) {
        const path = `${pack}/projects/${project}/Requirements/requirements.json`;
        if (!fs.existsSync(path)) continue;
        for (const { packId, elementId, helpURL } of readJSON(path).components) {
            if (packId !== "com.realmac.corepack") continue;
            assert.ok(helpLinks.has(elementId), `${project} / ${elementId}`);
            assert.equal(helpURL, helpLinks.get(elementId), `${project} / ${elementId}`);
        }
    }
});

test("the Markdown example links to the component's help page", () => {
    const id = "com.realmacsoftware.markdown";
    const template = fs.readFileSync(`${pack}/components/${id}/templates/index.html`, "utf8");
    assert.ok(template.includes(`](${helpLinks.get(id)})`));
});
