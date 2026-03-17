describe("contentfulClient module", () => {
  const origEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...origEnv };
  });

  afterAll(() => {
    process.env = origEnv;
  });

  it("calls createClient with env variables (first set)", () => {
    process.env.CONTENTFUL_SPACE_ID = "spaceid";
    process.env.CONTENTFUL_ACCESS_TOKEN = "accesstoken";
    process.env.ENVIRONMENT = "master";

    // reset modules so module picks up env changes
    jest.resetModules();

    // mock contentful createClient
    const createClient = jest.fn().mockReturnValue({ mocked: true });
    jest.doMock("contentful", () => ({ createClient }));

    const { getContentfulClient } = require("@/lib/contentfulClient");
    const client = getContentfulClient();

    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith({
      space: "spaceid",
      accessToken: "accesstoken",
      environment: "master",
      host: "cdn.contentful.com",
    });
    expect(client).toEqual({ mocked: true });
  });

  it("calls createClient with env variables (second set)", () => {
    process.env.CONTENTFUL_SPACE_ID = "my-space";
    process.env.CONTENTFUL_ACCESS_TOKEN = "my-token";
    process.env.ENVIRONMENT = "staging";

    // reset modules so module picks up env changes
    jest.resetModules();

    const createClient = jest.fn().mockReturnValue({ client2: true });
    jest.doMock("contentful", () => ({ createClient }));

    const { getContentfulClient } = require("@/lib/contentfulClient");
    const client = getContentfulClient();

    expect(createClient).toHaveBeenCalledWith({
      space: "my-space",
      accessToken: "my-token",
      environment: "staging",
      host: "cdn.contentful.com",
    });
    expect(client).toEqual({ client2: true });
  });
});
