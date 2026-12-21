import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { ToastProvider } from "../components/ToastProvider";
import Activities from "../pages/Activities";
import { mockMobileViewport, createMobileUser, mockCapacitorPlugins } from "./mobile-test-utils";

const add = vi.hoisted(() => vi.fn());

// Mock the activities store
vi.mock("../store/activities", () => ({
  useActivities: () => ({
    load: vi.fn(),
    items: [
      {
        id: "1",
        name: "Morning Workout",
        category: "Physical",
        status: "Pending",
        amount: "30 min",
      },
      {
        id: "2",
        name: "German Study",
        category: "Languages",
        status: "Done",
        amount: "1 hour",
      },
    ],
    loaded: true,
    add,
    toggle: vi.fn(),
    remove: vi.fn(),
  }),
}));

const renderActivitiesPage = () => {
  return render(
    <BrowserRouter>
      <ToastProvider>
        <Activities />
      </ToastProvider>
    </BrowserRouter>
  );
};

describe("Activities Page - Mobile Optimization", () => {
  // Mock Capacitor plugins
  mockCapacitorPlugins();

  beforeEach(() => {
    mockMobileViewport();
    vi.clearAllMocks();
  });

  it("renders with mobile-optimized layout", () => {
    renderActivitiesPage();

    expect(screen.getByText("Activities")).toBeInTheDocument();
    expect(screen.getByText("Add and manage your daily activities")).toBeInTheDocument();
  });

  it("has 44px minimum touch targets for actions", async () => {
    const user = createMobileUser();
    renderActivitiesPage();
    for (const input of screen.getAllByRole("checkbox")) {
      expect(input.closest("label")).toHaveClass("min-h-11", "min-w-11");
    }
    for (const button of screen.getAllByRole("button", { name: /delete/i })) {
      expect(button).toHaveClass("min-h-11", "min-w-11");
    }
    await user.click(screen.getByRole("button", { name: "Add new item" }));
    expect(screen.getByRole("button", { name: "Add Activity" })).toHaveClass("min-h-11");
  });

  it("provides proper form input experience on mobile", async () => {
    const user = createMobileUser();
    renderActivitiesPage();

    await user.click(screen.getByRole("button", { name: "Add new item" }));
    const nameInput = screen.getByPlaceholderText(/german study, workout/i);
    const categorySelect = screen.getByDisplayValue("Physical");
    const amountInput = screen.getByPlaceholderText(/30 min, 10 pages/i);

    // Check input attributes for mobile
    expect(nameInput).toHaveAttribute("autoCapitalize", "sentences");
    expect(nameInput).toHaveAttribute("autoCorrect", "on");
    expect(amountInput).toHaveAttribute("autoCapitalize", "sentences");
    expect(amountInput).toHaveAttribute("autoCorrect", "on");

    // Check font size is 16px to prevent zoom on iOS
    expect(nameInput).toHaveClass("text-[16px]");
    expect(categorySelect).toHaveClass("text-[16px]");
    expect(amountInput).toHaveClass("text-[16px]");

    // Test form interaction
    await user.type(nameInput, "Test Activity");
    await user.selectOptions(categorySelect, "Mental");
    await user.type(amountInput, "15 min");

    expect(nameInput).toHaveValue("Test Activity");
    expect(categorySelect).toHaveValue("Mental");
    expect(amountInput).toHaveValue("15 min");
    await user.click(screen.getByRole("button", { name: "Add Activity" }));
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("keeps the draft after a failed save and allows retry", async () => {
    add.mockRejectedValueOnce(new Error("Storage unavailable"));
    const user = createMobileUser();
    renderActivitiesPage();
    await user.click(screen.getByRole("button", { name: "Add new item" }));
    const input = screen.getByLabelText("Activity Name");
    await user.type(input, "Walk");
    const save = screen.getByRole("button", { name: "Add Activity" });
    await user.click(save);
    expect(input).toHaveValue("Walk");
    expect(save).toBeEnabled();
    await user.click(save);
    expect(add).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("has responsive grid layout that adapts to mobile", async () => {
    renderActivitiesPage();

    // The form should have responsive padding
    await createMobileUser().click(screen.getByRole("button", { name: "Add new item" }));
    const form = screen.getByRole("form", { name: "New activity" });
    expect(form).toHaveClass("p-4", "md:p-6");

    // Input grid should be responsive
    const categorySelect = screen.getByDisplayValue("Physical");
    const categoryContainer = categorySelect.closest(".grid");
    expect(categoryContainer).toHaveClass("grid-cols-1", "sm:grid-cols-2");
  });

  it("displays activities list with mobile-optimized styling", () => {
    renderActivitiesPage();

    // Check that activities are displayed
    expect(screen.getByText("Morning Workout")).toBeInTheDocument();
    expect(screen.getByText("German Study")).toBeInTheDocument();

    // Check responsive text sizing
    const activityItems = screen.getAllByText(/workout|study/i);
    activityItems.forEach(item => {
      expect(item).toHaveClass("text-sm", "md:text-base");
    });
  });

  it("shows the current activity count", () => {
    renderActivitiesPage();

    // Should show count of activities
    expect(screen.getByText(/2 activities shown/i)).toBeInTheDocument();
  });

  it("has accessible touch interactions with proper aria labels", () => {
    renderActivitiesPage();

    const deleteButtons = screen.getAllByLabelText(/delete/i);
    expect(deleteButtons).toHaveLength(2);

    // Check that delete buttons have proper aria labels
    expect(screen.getByLabelText("Delete Morning Workout")).toBeInTheDocument();
    expect(screen.getByLabelText("Delete German Study")).toBeInTheDocument();
  });
});
