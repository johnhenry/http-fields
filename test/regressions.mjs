import { test, describe } from "node:test";
import assert from "node:assert";
import { parse, serialize, displayString } from "../index.mjs";
import { serializeCacheStatus } from "../headers.mjs";

describe("String serialization is ASCII-only", () => {
  for (const [name, value] of [
    ["a non-ASCII letter", "caf\u00e9"],
    ["a C1 control character", "a\u0085b"],
    ["a line separator", "a\u2028b"],
    ["the first code point above ~", "\u0080"],
  ]) {
    test(`rejects ${name}`, () => {
      assert.throws(() => serialize({ value }, "item"), /invalid/i);
    });
  }

  test("still accepts every printable ASCII character", () => {
    const value = Array.from({ length: 95 }, (_, i) =>
      String.fromCharCode(0x20 + i)
    ).join("");
    const wire = serialize({ value }, "item");
    assert.strictEqual(parse(wire, "item").value, value);
  });

  test("applies to Cache-Status names and details", () => {
    assert.throws(() => serializeCacheStatus([{ cache: "caf\u00e9" }]));
    assert.throws(() =>
      serializeCacheStatus([{ cache: "c", detail: "caf\u00e9" }])
    );
  });
});

describe("serializer input checks", () => {
  test("rejects a display string without a string value", () => {
    for (const value of [undefined, null, 1]) {
      assert.throws(
        () => serialize({ value: { type: "displaystring", value } }, "item"),
        /Display string/
      );
    }
  });

  test("rejects a display string with a lone surrogate", () => {
    for (const value of ["\ud800", "a\udc00b"]) {
      assert.throws(
        () => serialize({ value: displayString(value) }, "item"),
        /surrogate/
      );
    }
  });

  test("still accepts a surrogate pair", () => {
    assert.strictEqual(
      serialize({ value: displayString("\u{1f600}") }, "item"),
      '%"%f0%9f%98%80"'
    );
  });

  test("rejects non-integer Cache-Status ttl and fwdStatus", () => {
    assert.throws(
      () => serializeCacheStatus([{ cache: "c", ttl: 1.5 }]),
      /ttl must be an integer/
    );
    assert.throws(
      () => serializeCacheStatus([{ cache: "c", fwdStatus: "304" }]),
      /fwdStatus must be an integer/
    );
  });

  test("rejects a non-string Cache-Status detail", () => {
    assert.throws(
      () => serializeCacheStatus([{ cache: "c", detail: 123 }]),
      /detail must be a string/
    );
  });
});

// A quadratic parser takes many seconds on these; a linear one, milliseconds.
describe("parse time on very large values", () => {
  const n = 100_000;
  for (const [name, input, type] of [
    ["token", "a".repeat(n), "item"],
    ["string", `"${"a".repeat(n)}"`, "item"],
    ["list", Array(n / 2).fill("a").join(","), "list"],
  ]) {
    test(`parses a large ${name} quickly`, { timeout: 60_000 }, () => {
      const start = performance.now();
      parse(input, type);
      const elapsed = performance.now() - start;
      assert.ok(elapsed < 2000, `took ${Math.round(elapsed)} ms`);
    });
  }
});
