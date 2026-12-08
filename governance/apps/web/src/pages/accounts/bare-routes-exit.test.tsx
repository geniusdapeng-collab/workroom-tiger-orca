import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import InviteAccept from "./InviteAccept";
import Login from "./Login";

/**
 * bare 路由（不挂左侧主导航）必须自带可见返回/退出出口。
 * 台账《STATE-UI-CLOSE-AFFORDANCE》：打开后只能靠浏览器后退的页面按未完成处理。
 */
describe("bare 路由页面的可见出口", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("隔离夹具登录页保留返回经营首页的可见出口", () => {
    vi.stubEnv("VITE_WORKLOOM_TEST_FIXTURES", "1");
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/login"]}>
        <Login />
      </MemoryRouter>,
    );
    expect(html).toContain("返回经营首页");
  });

  it("正式登录页提供开通和邀请码入口，避免返回未登录工作区", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/login"]}><Login /></MemoryRouter>);
    expect(html).toContain("注册开通");
    expect(html).toContain("接受成员邀请");
    expect(html).not.toContain("返回经营首页");
  });

  it("邀请接受页除登录入口外提供返回应用出口", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/invite"]}>
        <InviteAccept />
      </MemoryRouter>,
    );
    expect(html).toContain("返回经营首页");
    expect(html).toContain("去登录");
  });

  it("开发矩阵页自带返回经营主页出口，且路由仍受双重开关守卫", () => {
    const matrix = readFileSync(new URL("../dev/DevMatrix.tsx", import.meta.url), "utf8");
    expect(matrix).toContain("返回经营主页");
    const app = readFileSync(new URL("../../App.tsx", import.meta.url), "utf8");
    expect(app).toContain("import.meta.env.DEV && import.meta.env.VITE_ENABLE_UI_DIAGNOSTICS === \"true\"");
  });
});
