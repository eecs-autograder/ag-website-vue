import * as fs from "fs";
import * as path from "path";

import { AGTestSuite, HandgradingRubric } from "ag-client-typescript";
import { expect, type Locator, type Page, test } from "@playwright/test";

import { api_fake_auth, fake_login, run_in_django_shell } from "../utils";

// Opens every page and tab with real data and checks that nothing is logged as
// an error or a Vue warning. Also checks the behavior that jsdom can't cover:
// drag and drop, charts, and large files.

const SEED_SCRIPT = fs.readFileSync(
  path.join(__dirname, "seed_smoke.py"),
  "utf-8",
);

interface SeedData {
  course_pk: number;
  project_pk: number;
  admin: string;
  student: string;
}

const PROJECT_ADMIN_TABS = [
  "settings",
  "instructor_files",
  "expected_student_files",
  "test_cases",
  "mutation_testing",
  "edit_groups",
  "download_grades",
  "rerun_tests",
  "handgrading",
  "stats",
];
const PROJECT_TABS = [
  "submit",
  "my_submissions",
  "student_lookup",
  "handgrading",
];
const COURSE_ADMIN_TABS = [
  "settings",
  "admin_roster",
  "staff_roster",
  "student_roster",
  "handgrader_roster",
  "projects",
  "sandbox_images",
  "late_days",
];

let seed: SeedData;
let problems: string[];

test.describe("smoke tests", () => {
  test.describe.configure({ timeout: 60_000 });

  test.beforeAll(() => {
    const { stdout } = run_in_django_shell(SEED_SCRIPT);
    seed = JSON.parse(stdout.trim().split("\n").pop()!) as SeedData;
  });

  test.beforeEach(({ page }) => {
    problems = [];
    page.on("pageerror", (error) => problems.push(String(error)));
    page.on("console", (message) => {
      // The app handles 4xx responses that it expects, e.g. when a user doesn't
      // have an ultimate submission. visit() checks for unexpected ones.
      // WebKit also logs requests that were canceled by navigating away.
      if (
        message.text().startsWith("Failed to load resource") ||
        message.text() === "AxiosError: Network Error"
      ) {
        return;
      }
      if (message.type() === "error" || message.text().includes("[Vue warn]")) {
        problems.push(`${page.url()}: ${message.text()}`);
      }
    });
  });

  async function visit(page: Page, url: string) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#app > *").first()).toBeVisible();
    await expect(page.locator("#global-error-banner")).toBeHidden();
  }

  const ADMIN_PAGES: [string, () => string[]][] = [
    [
      "course",
      () => [
        "/",
        `/web/course/${seed.course_pk}`,
        ...COURSE_ADMIN_TABS.map(
          (tab) => `/web/course_admin/${seed.course_pk}?current_tab=${tab}`,
        ),
      ],
    ],
    [
      "project admin",
      () =>
        PROJECT_ADMIN_TABS.map(
          (tab) => `/web/project_admin/${seed.project_pk}?current_tab=${tab}`,
        ),
    ],
    [
      "project and other",
      () => [
        ...PROJECT_TABS.map(
          (tab) => `/web/project/${seed.project_pk}?current_tab=${tab}`,
        ),
        "/web/__apitoken__",
        "/__demos__",
      ],
    ],
  ];
  for (const [name, get_urls] of ADMIN_PAGES) {
    test(`${name} pages render without errors as admin`, async ({ page }) => {
      await fake_login(page.context(), seed.admin);
      for (const url of get_urls()) {
        await visit(page, url);
      }
      expect(problems).toEqual([]);
    });
  }

  test("pages and tabs render without errors as student", async ({ page }) => {
    await fake_login(page.context(), seed.student);
    await visit(page, "/");
    for (const tab of ["submit", "my_submissions", "handgrading_result"]) {
      await visit(page, `/web/project/${seed.project_pk}?current_tab=${tab}`);
    }
    expect(problems).toEqual([]);
  });

  test("charts are drawn", async ({ page }) => {
    await fake_login(page.context(), seed.admin);
    await visit(
      page,
      `/web/project_admin/${seed.project_pk}?current_tab=stats`,
    );
    for (const header of await page.locator(".stats-header-text").all()) {
      await header.click();
    }
    await expect(page.locator("canvas").first()).toBeVisible();
    await page.waitForTimeout(1500);
    const blank_charts = await page.locator("canvas").evaluateAll(
      (canvases) =>
        (canvases as HTMLCanvasElement[]).filter((canvas) => {
          const data = canvas
            .getContext("2d")!
            .getImageData(0, 0, canvas.width, canvas.height).data;
          return !data.some((value) => value !== 0);
        }).length,
    );
    expect(blank_charts).toBe(0);
    expect(problems).toEqual([]);
  });

  async function drag_below(page: Page, source: Locator, target: Locator) {
    await source.scrollIntoViewIfNeeded();
    const from = (await source.boundingBox())!;
    const to = (await target.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + 5, from.y + 15, { steps: 5 });
    const end_x = to.x + to.width / 2;
    const end_y = to.y + to.height - 2;
    await page.mouse.move(end_x, end_y, { steps: 20 });
    // Browsers send drag events at a limited rate, so keep moving on the target
    // until the list has caught up.
    for (let i = 0; i < 10; ++i) {
      await page.mouse.move(end_x + (i % 2), end_y);
      await page.waitForTimeout(50);
    }
    await page.mouse.up();
  }

  test("drag and drop saves the new order", async ({ page }) => {
    // This changes the data, so don't share it with the other tests.
    const { stdout } = run_in_django_shell(SEED_SCRIPT);
    const own_seed = JSON.parse(stdout.trim().split("\n").pop()!) as SeedData;

    await fake_login(page.context(), own_seed.admin);
    const url = `/web/project_admin/${own_seed.project_pk}?current_tab=`;

    await visit(page, url + "test_cases");
    const handles = page.locator(".panel.level-0 .handle");
    await expect(handles).toHaveCount(3);
    await drag_below(
      page,
      handles.nth(0),
      page.locator(".panel.level-0").nth(2),
    );
    await expect(page.locator(".panel.level-0 .text")).toContainText([
      "Suite 1",
      "Suite 2",
      "Suite 0",
    ]);

    api_fake_auth(own_seed.admin);
    await expect
      .poll(async () =>
        (await AGTestSuite.get_all_from_project(own_seed.project_pk)).map(
          (suite) => suite.name,
        ),
      )
      .toEqual(["Suite 1", "Suite 2", "Suite 0"]);

    await visit(page, url + "handgrading");
    const criteria = page.locator("#criteria-column .handle");
    await expect(criteria).toHaveCount(3);
    await drag_below(page, criteria.nth(0), criteria.nth(2));
    await expect
      .poll(async () =>
        (
          await HandgradingRubric.get_from_project(own_seed.project_pk)
        ).criteria.map((criterion) => criterion.short_description),
      )
      .toEqual(["Criterion 1", "Criterion 2", "Criterion 0"]);
    expect(problems).toEqual([]);
  });

  test("large files are paged", async ({ page }) => {
    await fake_login(page.context(), seed.student);
    await visit(
      page,
      `/web/project/${seed.project_pk}?current_tab=my_submissions`,
    );
    await page.getByRole("button", { name: "big.py" }).first().click();
    // Lines are rendered 1000 at a time.
    await expect(page.getByRole("row", { name: /value_999 / })).toBeVisible({
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Show more" }).click();
    await expect(page.getByRole("row", { name: /value_1499 / })).toBeVisible({
      timeout: 20_000,
    });
    expect(problems).toEqual([]);
  });
});
