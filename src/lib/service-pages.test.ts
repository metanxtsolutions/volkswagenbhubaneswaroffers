import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { servicePageCtas } from "./service-pages";

const service = { phone: "+91 91477 67545", whatsapp: "919147767545" };
const workshops = [
  { slug: "tata-workshop-arupota", name: "TATA Workshop, Arupota", phone: "+91 90000 00001", whatsapp: "" },
  { slug: "tata-workshop-titagarh", name: "TATA Workshop, Barrackpore", phone: "", whatsapp: "919000000002" },
];

describe("service page calls to action", () => {
  it("point the service page at the service team and its own form", () => {
    const ctas = servicePageCtas("/service", service, workshops);
    assert.equal(ctas?.bookHref, "#book");
    assert.equal(ctas?.phone, service.phone);
    assert.equal(ctas?.whatsapp, service.whatsapp);
    assert.match(ctas?.whatsappMessage ?? "", /book a service/);
    assert.equal(servicePageCtas("/service/periodic-maintenance", service, workshops)?.bookHref, "#book");
  });

  it("use a workshop's own numbers where it has them, and the service team's otherwise", () => {
    const arupota = servicePageCtas("/locations/tata-workshop-arupota", service, workshops);
    assert.equal(arupota?.bookHref, "#enquire");
    assert.equal(arupota?.phone, "+91 90000 00001");
    assert.equal(arupota?.whatsapp, service.whatsapp);
    assert.match(arupota?.whatsappMessage ?? "", /TATA Workshop, Arupota/);

    const titagarh = servicePageCtas("/locations/tata-workshop-titagarh", service, workshops);
    assert.equal(titagarh?.phone, service.phone);
    assert.equal(titagarh?.whatsapp, "919000000002");
  });

  it("leave every other page to the default test drive buttons", () => {
    for (const path of ["/", "/cars/tata-nexon", "/locations", "/locations/tata-showroom-behala", "/service/extra", "/test-drive"]) {
      assert.equal(servicePageCtas(path, service, workshops), null, path);
    }
  });
});
