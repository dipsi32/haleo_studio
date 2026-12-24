import { describe, expect, it } from "vitest";
import { buildNews, money, newsLine, projectTitle, shareText, viewOf, type FeedRow } from "./blockFeed";

// Real rows from San José's open data (people's names left out, as the reader ignores them).
const BUILDING: (FeedRow & { PERMITVALUATION?: string })[] = [
  { gx_location: "2333  SAMARITAN DR  , SAN JOSE CA 95124", FOLDERNUMBER: "A1", FOLDERNAME: "GOOD SAMARITAN (BEPM 80%) BALANCE-TO-COMPLETE PARKING GARAGE", WORKDESCRIPTION: "New Construction", SUBTYPEDESCRIPTION: "Parking Garage", ISSUEDATE: "7/10/2026 12:00:00 AM", PERMITVALUATION: "29282400" },
  { gx_location: "2333  SAMARITAN DR  , SAN JOSE CA 95124", FOLDERNUMBER: "A2", FOLDERNAME: "GOOD SAMARITAN (BEPM 20%) FOUNDATION ONLY PARKING GARAGE", WORKDESCRIPTION: "New Construction", SUBTYPEDESCRIPTION: "Parking Garage", ISSUEDATE: "3/1/2026 12:00:00 AM", PERMITVALUATION: "7320600" },
  // The same permit again, from the under-inspection feed: counted once.
  { gx_location: "2333  SAMARITAN DR  , SAN JOSE CA 95124", FOLDERNUMBER: "A2", FOLDERNAME: "GOOD SAMARITAN (BEPM 20%) FOUNDATION ONLY PARKING GARAGE", WORKDESCRIPTION: "New Construction", SUBTYPEDESCRIPTION: "Parking Garage", ISSUEDATE: "3/1/2026 12:00:00 AM", PERMITVALUATION: "7320600" },
  { gx_location: "1803  BRADFORD WY  , SAN JOSE CA 95124-3011", FOLDERNUMBER: "B1", FOLDERNAME: "1803 BRADFORD (BEMP 100%) NEW CONSTRUCTION ", WORKDESCRIPTION: "New Construction", SUBTYPEDESCRIPTION: "Apartment", ISSUEDATE: "8/7/2026 12:00:00 AM", PERMITVALUATION: "1810686" },
  { gx_location: "1869  CAMDEN AV  , SAN JOSE CA 95124-3022", FOLDERNUMBER: "C1", FOLDERNAME: "MCDONALD'S (BEPM 100%) DEMO/REBUILD ", WORKDESCRIPTION: "Additions/Alterations", SUBTYPEDESCRIPTION: "Restaurant", ISSUEDATE: "5/2/2026 12:00:00 AM", PERMITVALUATION: "1000000" },
  { gx_location: "14381  BERCAW LN  , SAN JOSE CA 95124-0028", FOLDERNUMBER: "D1", FOLDERNAME: "FIRE DAMAGE SURVEY", WORKDESCRIPTION: "Fire", SUBTYPEDESCRIPTION: "Survey", ISSUEDATE: "4/30/2018 12:00:00 AM", PERMITVALUATION: "9000000" },
];
const PLANNING = [
  { gx_location: "14200  UNION AV  ,  CA 95124", FOLDERDESCRIPTION: "Development Permit", SUBDESCRIPTION: "Planned Development Permit/Amendment", WORKDESCRIPTION: "Mixed Use", ISSUEDATE: "9/30/2026 12:00:00 AM" },
  { gx_location: "2425 S BASCOM AV  , SAN JOSE CA 95124", FOLDERDESCRIPTION: "Zoning Verification Letters", SUBDESCRIPTION: "ABC License Verification", WORKDESCRIPTION: "On-Site Consumption (Restaurant/Bar)", ISSUEDATE: "6/29/2026 12:00:00 AM" },
  { gx_location: "15345  WILLOW DR  , SAN JOSE CA 95124-0000", FOLDERDESCRIPTION: "Tree Removal Permit", SUBDESCRIPTION: "Live Tree", WORKDESCRIPTION: "Single-Family Residence, private lot", ISSUEDATE: "10/20/2026 12:00:00 AM" },
  { gx_location: "1737  VALPICO DR  , SAN JOSE CA 95124-1957", FOLDERDESCRIPTION: "Tree Removal Permit", SUBDESCRIPTION: "Dead Tree", WORKDESCRIPTION: "Single-Family Residence, private lot", ISSUEDATE: "10/8/2026 12:00:00 AM" },
  { gx_location: "2699  UNION AV  , SAN JOSE CA 95124", FOLDERDESCRIPTION: "Over the Counter", SUBDESCRIPTION: "Sign Permit", ISSUEDATE: "12/9/2026 12:00:00 AM" },
  { gx_location: "1616  MATSON DR  , SAN JOSE CA 95124-3224", FOLDERDESCRIPTION: "Zoning Verification Letters", SUBDESCRIPTION: "Massage Letter", WORKDESCRIPTION: "Massage Parlor", ISSUEDATE: "10/14/2026 12:00:00 AM" },
  { gx_location: "1037  RAFAEL DR  , SAN JOSE CA 95120-1827", FOLDERDESCRIPTION: "Tree Removal Permit", SUBDESCRIPTION: "Unsuitable Tree", ISSUEDATE: "11/30/2026 12:00:00 AM" },
];

describe("the talk of the ZIP", () => {
  const news = buildNews(BUILDING, PLANNING, "95124", 10);
  it("leads with what's proposed, then the biggest jobs, trees and signs", () => {
    expect(news.map((n) => n.kind)).toEqual(["development", "restaurant", "big", "big", "big", "trees", "sign"]);
    expect(news[0].title).toBe("Something new is planned at 14200 Union Ave");
    expect(news[0].detail).toBe("The owner filed plans with the city: a mixed-use project.");
  });
  it("adds up a project's permits once each, and names it plainly", () => {
    const big = news.filter((n) => n.kind === "big");
    expect(big.map((n) => n.title)).toEqual(["Good Samaritan parking garage", "New apartment building", "McDonald's teardown and rebuild"]);
    expect(big[0].value).toBe(29282400 + 7320600);
    expect(big[0].detail).toBe("The permits here add up to $37M, by the city's figures.");
  });
  it("tallies trees for the ZIP, and leaves out what isn't neighbor news", () => {
    expect(news.find((n) => n.kind === "trees")?.title).toBe("2 trees cleared to come down in 95124");
    expect(JSON.stringify(news)).not.toMatch(/massage|fire|Bercaw/i);
  });
  it("puts the news first in the post", () => {
    const text = shareText("Zinnia Ln", "95124", viewOf([], "Zinnia Ln"), news);
    expect(text.split("\n").slice(0, 3)).toEqual([
      "What's going on around Zinnia Ln, from the city's records:",
      "Something new is planned at 14200 Union Ave",
      "A restaurant or bar may be coming to 2425 S Bascom Ave",
    ]);
    expect(newsLine(news[2])).toBe("Good Samaritan parking garage at 2333 Samaritan Dr: $37M in permits");
  });
  it("writes money and titles the way people say them", () => {
    expect(money(36603000)).toBe("$37M");
    expect(money(1810686)).toBe("$1.8M");
    expect(money(850000)).toBe("$850K");
    expect(projectTitle("SJ WATER (BEP 100%) CONCRETE TANKS AND SOLAR PANEL")).toBe("San José Water concrete tanks and solar panel");
  });
});
