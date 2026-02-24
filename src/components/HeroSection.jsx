import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/* ─── Starfield helper (runs once at module load, never on re-render) ─── */
function generateStars(count, sizeRange, layer) {
    return Array.from({ length: count }, (_, i) => ({
        id: `${layer}-${i}`,
        top: `${Math.random() * 100}%`,
        left: `${Math.random() * 100}%`,
        size: sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]),
        duration: `${2 + Math.random() * 4}s`,
        delay: `${Math.random() * 4}s`,
        layer,
    }))
}

const STARS = [
    ...generateStars(80, [1, 2], 1),
    ...generateStars(50, [1.5, 3], 2),
    ...generateStars(30, [2, 4], 3),
]

const LETTERS = 'WELCOME IITZFIZZ'.split('')

const STATS = [
    { id: 'card1', num: '58%', desc: 'Student\nengagement rise', cardClass: 'stat-card-1', style: { top: '8%', right: '32%' } },
    { id: 'card2', num: '3.2×', desc: 'Faster resource\naccess', cardClass: 'stat-card-2', style: { bottom: '10%', right: '28%' } },
    { id: 'card3', num: '27%', desc: 'Less campus\nfriction', cardClass: 'stat-card-3', style: { top: '8%', right: '7%' } },
    { id: 'card4', num: '94%', desc: 'User satisfaction\nachieved', cardClass: 'stat-card-4', style: { bottom: '10%', right: '5%' } },
]

export default function HeroSection() {
    const sectionRef = useRef(null)
    const orbRef = useRef(null)
    const trailRef = useRef(null)
    const letterRowRef = useRef(null)
    const letterRefs = useRef([])
    const starLayerRefs = useRef([null, null, null])
    const statRefs = useRef({})
    const cursorRef = useRef(null)

    /* ── Cursor glow (rAF-throttled) ── */
    useEffect(() => {
        const el = cursorRef.current
        if (!el) return
        let raf, cx = -999, cy = -999
        const onMove = e => {
            cx = e.clientX; cy = e.clientY
            if (!raf) raf = requestAnimationFrame(() => {
                el.style.left = cx + 'px'
                el.style.top = cy + 'px'
                raf = null
            })
        }
        window.addEventListener('mousemove', onMove, { passive: true })
        return () => {
            window.removeEventListener('mousemove', onMove)
            if (raf) cancelAnimationFrame(raf)
        }
    }, [])

    /* ── Parallax star layers (rAF-throttled) ── */
    useEffect(() => {
        let raf, lastY = -1
        const speeds = [0.07, 0.17, 0.27]
        const onScroll = () => {
            const y = window.scrollY
            if (y === lastY) return
            lastY = y
            if (!raf) raf = requestAnimationFrame(() => {
                starLayerRefs.current.forEach((el, i) => {
                    if (el) el.style.transform = `translate3d(0,${y * speeds[i]}px,0)`
                })
                raf = null
            })
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            window.removeEventListener('scroll', onScroll)
            if (raf) cancelAnimationFrame(raf)
        }
    }, [])

    /* ── GSAP animations ── */
    useEffect(() => {
        // Small delay lets the DOM settle before measuring
        const timer = setTimeout(() => {
            const section = sectionRef.current
            const orb = orbRef.current
            const trail = trailRef.current
            const row = letterRowRef.current
            if (!section || !orb || !trail || !row) return

            /* 1. Entrance timeline */
            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .fromTo('.hero-tagline', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8 })
                .fromTo('.hero-headline', { opacity: 0, y: 44, skewX: -3 }, { opacity: 1, y: 0, skewX: 0, duration: 0.9 }, '-=0.4')
                .fromTo('.hero-sub', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.65 }, '-=0.45')

            /* 2. Orb scroll animation */
            const ORB_W = 100          // matches .orb width in index.css
            const strip = trail.parentElement  // .orb-track-strip
            const stripW = strip ? strip.offsetWidth : window.innerWidth
            const endX = stripW - ORB_W - 16  // stops 16px from right edge

            // Measure letter center positions relative to track strip LEFT edge
            // We need absolute screen coords to compare with orb screen coords
            const cachedLetters = [...letterRefs.current]

            // Pre-compute absolute letter positions once
            let letterMidsAbs = []
            const computeLetterMids = () => {
                letterMidsAbs = cachedLetters.map(el => {
                    if (!el) return 0
                    const r = el.getBoundingClientRect()
                    return r.left + r.width / 2
                })
            }
            computeLetterMids()

            gsap.to(orb, {
                x: endX,
                ease: 'none',
                scrollTrigger: {
                    trigger: section,
                    start: 'top top',
                    end: 'bottom top',
                    scrub: 0.6,
                    onUpdate() {
                        // Current orb center in screen space
                        const orbRect = orb.getBoundingClientRect()
                        const orbCenterX = orbRect.left + ORB_W / 2

                        // Trail width = distance from strip left to orb center
                        const stripRect = strip ? strip.getBoundingClientRect() : { left: 0 }
                        const trailWidth = orbCenterX - stripRect.left
                        trail.style.width = Math.max(0, trailWidth) + 'px'

                        // Reveal letters that the orb has passed
                        cachedLetters.forEach((el, i) => {
                            if (!el) return
                            const mid = letterMidsAbs[i]
                            const revealed = orbCenterX >= mid - 6
                            el.style.opacity = revealed ? '1' : '0'
                            el.classList.toggle('revealed', revealed)
                        })
                    },
                },
            })

            /* 3. Stat cards — spring-style ease, staggered scroll points */
            const scrollPoints = [280, 460, 640, 820]
            STATS.forEach(({ id }, i) => {
                const el = statRefs.current[id]
                if (!el) return
                gsap.fromTo(
                    el,
                    { opacity: 0, y: 28, scale: 0.94 },
                    {
                        opacity: 1, y: 0, scale: 1,
                        ease: 'back.out(1.4)',
                        scrollTrigger: {
                            trigger: section,
                            start: `top+=${scrollPoints[i]} top`,
                            end: `top+=${scrollPoints[i] + 160} top`,
                            scrub: false,
                            toggleActions: 'play none none reverse',
                        },
                    }
                )
            })
        }, 80)

        return () => {
            clearTimeout(timer)
            ScrollTrigger.getAll().forEach(t => t.kill())
        }
    }, [])

    return (
        <>
            {/* Cursor glow */}
            <div id="cursor-glow" ref={cursorRef} />

            {/* ════ HERO SCROLL SECTION ════ */}
            <section className="hero-section" ref={sectionRef}>
                <div className="hero-track">

                    {/* Ambient blobs */}
                    <div className="blob blob-1" />
                    <div className="blob blob-2" />
                    <div className="blob blob-3" />

                    {/* Starfield — 3 parallax layers */}
                    <div className="starfield">
                        {[0, 1, 2].map(layerIdx => (
                            <div
                                key={layerIdx}
                                style={{ position: 'absolute', inset: 0, willChange: 'transform' }}
                                ref={el => { starLayerRefs.current[layerIdx] = el }}
                            >
                                {STARS.filter(s => s.layer === layerIdx + 1).map(star => (
                                    <div
                                        key={star.id}
                                        className="star"
                                        style={{
                                            top: star.top,
                                            left: star.left,
                                            width: `${star.size}px`,
                                            height: `${star.size}px`,
                                            '--duration': star.duration,
                                            '--delay': star.delay,
                                            '--base-op': 0.3 + layerIdx * 0.12,
                                        }}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>

                    {/* Header */}
                    <header className="hero-header">
                        <p className="hero-tagline">The future of campus tech</p>
                        <h1 className="hero-headline">Ignite. Innovate. IITFizz.</h1>
                        <p className="hero-sub">Where bold ideas meet unstoppable execution</p>
                    </header>

                    {/* Stat cards */}
                    {STATS.map(stat => (
                        <div
                            key={stat.id}
                            className={`stat-card ${stat.cardClass}`}
                            style={stat.style}
                            ref={el => { statRefs.current[stat.id] = el }}
                        >
                            <span className="stat-num">{stat.num}</span>
                            <span className="stat-desc" style={{ whiteSpace: 'pre-line' }}>{stat.desc}</span>
                        </div>
                    ))}

                    {/* Orb track strip */}
                    <div className="orb-track-wrapper">
                        <div className="orb-track-strip">
                            <div className="orb-trail" ref={trailRef} />
                            <div className="orb-container" ref={orbRef}>
                                <div className="orb">
                                    <div className="orb-ring" />
                                    <div className="orb-core" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Letter reveal row */}
                    <div className="letter-row" ref={letterRowRef}>
                        {LETTERS.map((char, i) => (
                            <span
                                key={i}
                                className={`rev-letter${char === ' ' ? ' space' : ''}`}
                                ref={el => { letterRefs.current[i] = el }}
                            >
                                {char === ' ' ? '\u00A0' : char}
                            </span>
                        ))}
                    </div>

                    {/* Scroll indicator */}
                    <div className="scroll-indicator">
                        <div className="scroll-mouse" />
                        <span>scroll</span>
                    </div>

                </div>
            </section>

            {/* ════ BELOW FOLD ════ */}
            <section className="below-fold">
                <div className="below-fold-inner">
                    <h2>Built for the bold generation</h2>
                    <p>
                        IITFizz is the all-in-one platform designed for IIT students and
                        innovators — connecting talent, resources, and opportunity at the
                        speed of ambition.
                    </p>
                </div>
            </section>
        </>
    )
}