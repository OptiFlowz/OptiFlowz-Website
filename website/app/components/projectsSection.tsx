"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowSVG, CREATIVE_ROOM_URL } from "../constants";
import LazyContactForm from "./lazyContactForm";

const projects = [
  {
    name: "CreativeRoom",
    image: "/creativeroom/project.png",
    alt: "MacBook displaying the CreativeRoom website and three Bloom Live poster designs",
    title: "Open-Source Design Studio for Mac",
    description: "We built CreativeRoom so designers can draw vectors, prototype interfaces and create presentations in one free Mac app.",
    details: "Keep projects on your Mac and work offline, invite a teammate to edit live or host a shared library on your own server.",
    tags: ["macOS", "SwiftUI", "Metal"],
    href: CREATIVE_ROOM_URL,
  },
  {
    name: "EAES Video Corner",
    image: "/eaes-mockup-v2.webp",
    alt: "EAES Video Corner Platform",
    title: "Custom Video Platform for Surgical Education",
    description: "Developed for EAES, VideoCorner is a custom streaming platform serving surgical education across Europe.",
    details: "We built a scalable infrastructure to host complex medical curricula and deliver high-performance video content to thousands of professionals.",
    tags: ["React", "Video Streaming", "EdTech"],
    href: "https://videocorner.eaes.eu/",
  },
  {
    name: "SAES Membership system",
    image: "/saes-mockup-v2.webp",
    alt: "SAES Membership System",
    title: "Course & Certification System",
    description: "A custom platform for the Association of Endoscopic Surgeons of Serbia (UEHS).",
    details: "We built an integrated course system for managing educational programs and automated certification, simplifying their entire training and tracking process.",
    tags: ["Wordpress", "FinTech", "EdTech"],
    href: "https://uehs.org.rs/",
  },
  {
    name: "SECHO Website & Membership System",
    image: "/secho-mockup-v5.webp",
    alt: "SECHO Membership System",
    title: "Membership, Course & Certification Platform",
    description: "A comprehensive platform for the Association for the Application of Ultrasound in Medicine and Biology of Serbia (SECHO).",
    details: "We built an integrated membership, course, and certification system for managing educational programs, member access, and automated credential tracking—streamlining their entire medical education and professional development process.",
    tags: ["Wordpress", "FinTech", "EdTech"],
    href: "https://secho.org/",
  },
];

export default function ProjectsSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);

  // Fade-in cards
  const [visibleSections, setVisibleSections] = useState<Set<number>>(new Set());

  // Dot positions (px inside timeline)
  const [dotTops, setDotTops] = useState<number[]>([]);
  const dotPositionsRef = useRef<number[]>([]);

  // Active dots
  const [activeDots, setActiveDots] = useState<Set<number>>(new Set());

  // Smooth arrow motion
  const targetY = useRef(0);
  const currentY = useRef(0);

  // Arrow direction
  const [isDirectionUp, setIsDirectionUp] = useState(false);
  const directionRef = useRef(false);
  const lastRawYRef = useRef(0);

  const setsEqual = (a: Set<number>, b: Set<number>) => {
    if (a.size !== b.size) return false;
    for (const v of a) if (!b.has(v)) return false;
    return true;
  };

  // offsetTop helper (ignores transforms)
  const getOffsetTopWithin = (el: HTMLElement, ancestor: HTMLElement) => {
    let top = 0;
    let node: HTMLElement | null = el;

    while (node && node !== ancestor) {
      top += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    return top;
  };

  const recalcDots = useCallback(() => {
    const timeline = timelineRef.current;
    const section = sectionRef.current;
    if (!timeline || !section) return;

    const anchors = section.querySelectorAll<HTMLElement>("[data-tl-anchor]");
    if (!anchors.length) return;

    const timelineTopInSection = getOffsetTopWithin(timeline, section);

    const positions = Array.from(anchors).map((el) => {
      const anchorTopInSection = getOffsetTopWithin(el, section);
      const anchorCenterInSection = anchorTopInSection + el.offsetHeight / 2;
      return anchorCenterInSection - timelineTopInSection; // px inside timeline
    });

    dotPositionsRef.current = positions;
    setDotTops(positions);
  }, []);

  // Fade-in observers
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    const cards = sectionRef.current?.querySelectorAll(".project-card-wrapper") ?? [];

    cards.forEach((card, index) => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleSections((prev) => new Set([...prev, index]));
          }
        },
        { threshold: 0.15 }
      );

      observer.observe(card);
      observers.push(observer);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  // Recalc when sections reveal (because transforms go to 0)
  useEffect(() => {
    requestAnimationFrame(() => recalcDots());
    const t = setTimeout(() => recalcDots(), 700); // match your 0.7s transition
    return () => clearTimeout(t);
  }, [visibleSections, recalcDots]);

  // Smooth arrow + active dots (optimized with IntersectionObserver)
  useEffect(() => {
    const arrow = arrowRef.current;
    const section = sectionRef.current;
    if (!arrow || !section) return;

    let raf = 0;
    let isVisible = false;

    const loop = () => {
      const dy = targetY.current - currentY.current;
      currentY.current += dy * 0.12;

      arrow.style.top = `${currentY.current}px`;

      const firstDot = dotPositionsRef.current[0];
      let shouldHide = false;
      if (typeof firstDot === "number") {
        const HIDE_OFFSET = 1;
        shouldHide = currentY.current < firstDot - HIDE_OFFSET;
        arrow.classList.toggle("hiddenDot", shouldHide);
      }

      const timeline = timelineRef.current;
      if (timeline) {
        const trailY = shouldHide ? 0 : Math.max(0, currentY.current);
        timeline.style.setProperty("--tl-progress-y", `${trailY.toFixed(1)}px`);
      }

      const pos = dotPositionsRef.current;
      const next = new Set<number>();
      for (let i = 0; i < pos.length; i++) {
        if (currentY.current >= pos[i] - 8) next.add(i);
      }

      setActiveDots((prev) => (setsEqual(prev, next) ? prev : next));

      if (isVisible) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    // IntersectionObserver to detect if section is visible
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;

        if (isVisible && raf === 0) {
          raf = requestAnimationFrame(loop);
        } else if (!isVisible && raf !== 0) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0 }
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      if (raf !== 0) cancelAnimationFrame(raf);
    };
  }, []);


  // Scroll -> compute targetY (NO morphing)
  useEffect(() => {
    recalcDots();

    const handleScroll = () => {
      const section = sectionRef.current;
      const timeline = timelineRef.current;
      if (!section || !timeline) return;

      const sectionRect = section.getBoundingClientRect();
      const timelineRect = timeline.getBoundingClientRect();
      const timelineHeight = timelineRect.height;

      const viewportTrigger = window.innerHeight * 0.25;
      const scrolledInto = viewportTrigger - sectionRect.top;
      const totalScrollable = sectionRect.height - window.innerHeight * 0.4;

      const progress = Math.min(Math.max(scrolledInto / totalScrollable, 0), 1);
      const rawY = progress * timelineHeight;

      // direction (based on rawY)
      const isUp = rawY < lastRawYRef.current;
      lastRawYRef.current = rawY;
      if (isUp !== directionRef.current) {
        directionRef.current = isUp;
        setIsDirectionUp(isUp);
      }

      // direct target (no magnet/snap/morph)
      targetY.current = rawY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", recalcDots);

    // Ensure correct measurements after layout/fonts/images
    requestAnimationFrame(() => recalcDots());
    setTimeout(() => recalcDots(), 50);
    window.addEventListener("load", recalcDots);

    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", recalcDots);
      window.removeEventListener("load", recalcDots);
    };
  }, [recalcDots]);

  return (
    <section className="projects-section" id="projects" ref={sectionRef}>
      <div className="projects-timeline-layout">
        {/* Timeline */}
        <div className="tl-track" ref={timelineRef} aria-hidden="true">
          <div className="tl-dashed-line" />

          {/* Scrolling arrow */}
          <div
            ref={arrowRef}
            className={`tl-arrow ${isDirectionUp ? "up" : ""}`}
            style={{ top: "0px" }} // updated via rAF
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M9 2L9 16M9 16L4 11M9 16L14 11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Dots */}
          {dotTops.map((top, i) => (
            <div
              key={i}
              className={`tl-dot ${activeDots.has(i) ? "active" : ""}`}
              style={{ top: `${top}px` }}
            >
              {ArrowSVG}
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="projects-content">
          {/* Our Projects - Section 0 */}
          <div className="project-card-wrapper visible">
            <div className="projects-intro">
              <h2 className="projects-title" data-tl-anchor>
                Our Projects
              </h2>
              <p className="projects-subtitle">
                Explore how we help industry leaders scale through custom
                engineering and high-performance digital solutions.
              </p>
            </div>
          </div>

          {projects.map((project, index) => (
            <div
              key={project.href}
              className={`project-card-wrapper ${visibleSections.has(index + 1) ? "visible" : ""}`}
            >
              <div className="project-label">
                <h3 data-tl-anchor>{project.name}</h3>
              </div>
              <div className="project-card">
                <Image
                  src={project.image}
                  alt={project.alt}
                  className="mockup-image"
                  width={1920}
                  height={1080}
                  sizes="(max-width: 500px) calc(100vw - 40px), (max-width: 800px) calc(100vw - 90px), (max-width: 950px) 400px, (max-width: 1200px) 500px, 650px"
                />
                <div className="project-card-info">
                  <div className="project-card-about">
                    <h4>{project.title}</h4>
                    <p>{project.description}</p>
                    <p>{project.details}</p>
                  </div>
                  <div className="project-tags">
                    {project.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
                  </div>
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button"
                    aria-label={`Visit website: ${project.name}`}
                  >
                    Visit website
                    {ArrowSVG}
                  </a>
                </div>
              </div>
            </div>
          ))}

          <div
            className={`project-card-wrapper relative ${visibleSections.has(projects.length + 1) ? "visible" : ""}`}
          >
            <div className="opacity-0 pointer-events-none absolute top-[-15vh] max-[800px]:top-[-7vh]" id="contactForm" aria-hidden="true" />
            <div className="project-label contact-heading">
              <h3 data-tl-anchor>You could be next...</h3>
              <Link href="/about-us#team" className="contact-team-link">
                <span>
                  {["pavle-v2", "stefan", "mihailo", "aleksandar"].map((photo, index) => (
                    <Image
                      key={photo}
                      src={`/about/team/${photo}.webp`}
                      style={{ animationDelay: `${index * 90}ms` }}
                      width={40}
                      height={40}
                      alt=""
                    />
                  ))}
                </span>
                <span className="contact-team-label">Meet the team</span>
              </Link>
            </div>

            <LazyContactForm />
          </div>
        </div>
        {/* /projects-content */}
      </div>
    </section>
  );
}
