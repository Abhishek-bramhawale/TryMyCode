"use client"

import { useRef } from "react"
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion"

const SENTENCE =
  "Building a space where teams write, run and debug code together, in real time."

function Word({
  children,
  progress,
  range,
  reduce,
}: {
  children: string
  progress: ReturnType<typeof useScroll>["scrollYProgress"]
  range: [number, number]
  reduce: boolean | null
}) {
  const opacity = useTransform(progress, range, reduce ? [1, 1] : [0.2, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}

export function ScrollReveal() {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "start 0.35"],
  })

  const words = SENTENCE.split(" ")

  return (
    <section className="container-page py-24 md:py-32 lg:py-40">
      <p
        ref={ref}
        className="headline-section mx-auto max-w-4xl text-center text-foreground"
      >
        {words.map((word, i) => {
          const start = i / words.length
          const end = start + 1 / words.length
          return (
            <Word
              key={`${word}-${i}`}
              progress={scrollYProgress}
              range={[start, end]}
              reduce={reduce}
            >
              {word}
            </Word>
          )
        })}
      </p>
    </section>
  )
}
