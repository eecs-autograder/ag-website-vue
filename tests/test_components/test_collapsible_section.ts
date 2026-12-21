import { VueWrapper } from "@vue/test-utils";

import CollapsibleSection from "@/components/CollapsibleSection.vue";
import { find_collapsible_section_header } from "@/tests/utils";
import { managed_mount } from "@/tests/setup";

describe("CollapsibleSection", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let wrapper: VueWrapper;
  beforeEach(() => {
    wrapper = managed_mount(CollapsibleSection, {
      props: { section_id: "test" },
      slots: {
        header: "Foo",
        body: "Bar",
      },
    });
  });
  test("renders header", () => {
    expect(wrapper.html()).toContain("Foo");
  });

  test("does not render body initially", () => {
    expect(wrapper.find(".collapsible-section-body-slot").isVisible()).toBe(
      false,
    );
  });

  test("renders header and body after header is clicked", async () => {
    await find_collapsible_section_header(wrapper).trigger("click");
    expect(wrapper.html()).toContain("Foo");
    expect(wrapper.html()).toContain("Bar");
  });

  test("hides body after header is clicked twice", async () => {
    await find_collapsible_section_header(wrapper).trigger("click");
    await find_collapsible_section_header(wrapper).trigger("click");
    expect(wrapper.html()).toContain("Foo");
    expect(wrapper.find(".collapsible-section-body-slot").isVisible()).toBe(
      false,
    );
  });
});
