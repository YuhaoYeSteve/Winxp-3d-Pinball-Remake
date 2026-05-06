import { render } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import Home from "@/app/page"
import { pinballPageContent } from "@/lib/pinball-content"

import type { PinballControlsProps } from "@/components/pinball-controls"
import type { PinballGameShellProps } from "@/components/pinball-game-shell"
import type { PinballHeroProps } from "@/components/pinball-hero"

const mockedComponents = vi.hoisted(() => ({
  hero: vi.fn(),
  shell: vi.fn(),
  controls: vi.fn(),
}))

vi.mock("@/components/pinball-hero", () => ({
  PinballHero: (props: PinballHeroProps) => {
    mockedComponents.hero(props)

    return <section data-testid="pinball-hero" />
  },
}))

vi.mock("@/components/pinball-game-shell", () => ({
  PinballGameShell: (props: PinballGameShellProps) => {
    mockedComponents.shell(props)

    return <section data-testid="pinball-game-shell" />
  },
}))

vi.mock("@/components/pinball-controls", () => ({
  PinballControls: (props: PinballControlsProps) => {
    mockedComponents.controls(props)

    return <section data-testid="pinball-controls" />
  },
}))

describe("Home", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("assembles page content into the hero, shell, and controls in order", () => {
    const { container } = render(<Home />)

    expect(mockedComponents.hero).toHaveBeenCalledOnce()
    expect(mockedComponents.hero.mock.calls[0][0]).toEqual({
      labels: pinballPageContent.labels,
      title: pinballPageContent.title,
      subtitle: pinballPageContent.subtitle,
    })

    expect(mockedComponents.shell).toHaveBeenCalledOnce()
    expect(mockedComponents.shell.mock.calls[0][0]).toEqual({
      embedSrc: pinballPageContent.embedSrc,
      embedTitle: pinballPageContent.embedTitle,
      mobileFallback: pinballPageContent.mobileFallback,
    })

    expect(mockedComponents.controls).toHaveBeenCalledOnce()
    expect(mockedComponents.controls.mock.calls[0][0]).toEqual({
      heading: pinballPageContent.controlsHeading,
      items: pinballPageContent.controlItems,
    })

    const main = container.querySelector("main")

    expect(main).not.toBeNull()
    expect(
      Array.from(main!.children).map((element) => element.getAttribute("data-testid"))
    ).toEqual([
      "pinball-hero",
      "pinball-game-shell",
      "pinball-controls",
    ])
  })
})
