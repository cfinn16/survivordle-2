import styles from "./SiteFooter.module.css";

/**
 * Disclaimer and data credits, required by CLAUDE.md ("Content and legal").
 * survivoR is MIT-licensed; its upstream sources are CC BY-SA, which asks for
 * attribution. Full notices are in the README.
 */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <p>
        An unofficial fan-made game. Not affiliated with or endorsed by CBS or
        Survivor.
      </p>
      <p>
        Castaway data from{" "}
        <a href="https://github.com/doehm/survivoR">survivoR</a> by Daniel Oehm
        (MIT), sourced from{" "}
        <a href="https://en.wikipedia.org/wiki/Survivor_(American_TV_series)">
          Wikipedia
        </a>{" "}
        and the <a href="https://survivor.fandom.com/">Survivor Wiki</a> (CC
        BY-SA).
      </p>
    </footer>
  );
}
