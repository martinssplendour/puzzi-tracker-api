import { getUserProfile } from "../controller";

test("getUserProfile returns expected user structure", () => {
  const profile = getUserProfile("123");
  expect(profile).toEqual({
    id: "123",
    name: "Example User",
    email: "user@example.com"
  });
});
