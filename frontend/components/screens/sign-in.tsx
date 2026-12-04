"use client"

import { useFormStatus } from "react-dom"
import { GoogleMark, Icon } from "@/components/icon"
import { signInWithGoogle } from "@/utils/authActions"

const DESK_PINS: Array<[number, number, string, string, string, number]> = [
  [214, 196, "#F8B500", "Product Designer", "Interview", 0],
  [250, 318, "#82B3FF", "Frontend Engineer", "Assessment", 1.2],
  [138, 430, "#B4B4BC", "Data Analyst", "Applied", 2.1],
  [1226, 176, "#62D690", "Platform Engineer", "Offer", 0.6],
  [1172, 312, "#F8B500", "Design Engineer", "Interview", 1.7],
  [1262, 424, "#B4B4BC", "UX Engineer", "Applied", 2.6],
]

const PHONE_PINS: Array<[number, number, string, string, string, number]> = [
  [18, 108, "#F8B500", "Product Designer", "Interview", 0],
  [150, 146, "#82B3FF", "Frontend Engineer", "Assessment", 1.2],
  [18, 748, "#62D690", "Platform Engineer", "Offer", 0.6],
  [168, 792, "#B4B4BC", "UX Engineer", "Applied", 2],
]

function Pins({
  pins,
  width,
  height,
}: {
  pins: Array<[number, number, string, string, string, number]>
  width: number
  height: number
}) {
  return (
    <div aria-hidden="true">
      {pins.map((pin) => (
        <div
          className="pin"
          key={`${pin[0]}-${pin[1]}`}
          style={{
            left: `${(pin[0] / width) * 100}%`,
            top: `${(pin[1] / height) * 100}%`,
            ["--c" as string]: pin[2],
            ["--dl" as string]: `${pin[5]}s`,
          }}
        >
          <span className="d0" />
          <span className="lb">
            {pin[3]} <b>{pin[4]}</b>
          </span>
        </div>
      ))}
    </div>
  )
}

function GoogleButton() {
  const { pending } = useFormStatus()
  return (
    <button className="gbtn" type="submit" disabled={pending}>
      <span className="gi">
        <GoogleMark />
      </span>
      {pending ? "Redirecting…" : "Continue with Google"}
    </button>
  )
}

export function SignIn({ callbackUrl }: { callbackUrl: string }) {
  return (
    <div className="si" data-theme="dark">
      <div className="glow" />
      <div className="grid" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="si-logo" src="/brand/logo.svg" alt="JobMap" />
      <div className="si-desk" aria-hidden="true">
        <svg className="arcs" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <path className="arc" d="M214 196 C 200 250, 230 280, 250 318" />
          <path className="arc" d="M250 318 C 190 340, 150 380, 138 430" />
          <path className="arc" d="M1226 176 C 1240 230, 1200 270, 1172 312" />
          <path className="arc" d="M1172 312 C 1230 340, 1260 380, 1262 424" />
          <path className="arc" d="M214 196 C 300 120, 420 90, 520 98" opacity="0.5" />
          <path className="arc" d="M1226 176 C 1140 110, 1030 92, 930 98" opacity="0.5" />
        </svg>
        <Pins pins={DESK_PINS} width={1440} height={900} />
      </div>
      <div className="si-phone" aria-hidden="true">
        <svg className="arcs" viewBox="0 0 390 844" preserveAspectRatio="none">
          <path className="arc" d="M40 110 C 60 120, 90 140, 116 152" />
          <path className="arc" d="M32 688 C 60 710, 120 730, 180 742" />
        </svg>
        <Pins pins={PHONE_PINS} width={390} height={844} />
      </div>
      <section className="sc">
        <div className="body">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mk" src="/brand/mark.svg" alt="" />
          <h1>
            Sign in to <span>JobMap</span>
          </h1>
          <p className="sub">Track every application in one place.</p>
          <form action={signInWithGoogle}>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <GoogleButton />
          </form>
          <p className="fine">Gmail import is a separate step after you sign in.</p>
        </div>
        <div className="feat">
          <div>
            <span className="ic">
              <Icon name="list" />
            </span>
            Track applications
          </div>
          <div>
            <span className="ic">
              <Icon name="mail" />
            </span>
            Import from Gmail
          </div>
          <div>
            <span className="ic">
              <Icon name="chart" />
            </span>
            See your pipeline
          </div>
        </div>
      </section>
      <div className="si-peek">
        <div className="gtag">
          <i />
          Preview · example data
        </div>
        <div className="glimpse">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/overview-peek.png" alt="" />
        </div>
      </div>
      <p className="si-caption">
        <i style={{ width: 5, height: 5, borderRadius: "50%", background: "#F8B500", display: "block" }} />
        Pins are example jobs
      </p>
    </div>
  )
}
