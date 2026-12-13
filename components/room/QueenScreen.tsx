/**
 * The desk monitor's screen in How I work (DESIGN.md §5.14, §8.3): the Queen
 * project (Visual CI, the visual regression testing tool) at every stage of the build.
 * Decorative (aria-hidden): each step's tab panel says the same thing in words.
 *
 * Layers, shown by the step variables on the nearest `[data-step]` (how.css):
 *   brief   Listen: the bug report that started it, in a plain text file
 *   wire    Think and Design & Code: a dashed wireframe of the dashboard
 *   ui      Design & Code onward: the finished review dashboard, revealed
 *           top-down by the scan line (`--scan`, scrubbed by scroll in camera mode)
 *   term    Ship: the release command types out "deployed"
 *   stats   Measure: the three numbers light up
 *
 * Sizes are in container units (cqw) so one markup works from a phone vignette
 * to the camera's close-up.
 */
export function QueenScreen() {
  return (
    <div className="scr" aria-hidden="true">
      <div className="scr__brief">
        <p className="scr__file">
          <span className="scr__dot" /> bug-report.txt
        </p>
        <p>
          <span className="scr__mark">›</span> A layout broke at one screen size.
        </p>
        <p>
          <span className="scr__mark">›</span> Unit tests passed. Review passed.
        </p>
        <p>
          <span className="scr__mark">›</span> Nobody looked at that size.
        </p>
        <p>
          <span className="scr__mark">›</span> How do we see it sooner?
          <span className="scr__caret" />
        </p>
      </div>

      <div className="scr__wire">
        <span className="wf wf--bar" />
        <span className="wf wf--shot wf--a" />
        <span className="wf wf--shot wf--b" />
        <span className="wf wf--line wf--l1" />
        <span className="wf wf--line wf--l2" />
        <span className="wf wf--btn" />
      </div>

      <div className="scr__clip">
        <div className="scr__ui">
          <div className="ui__bar">
            <span className="ui__logo" />
            <span>Visual CI</span>
            <span className="ui__pr">PR #42</span>
          </div>
          <div className="ui__shots">
            <div className="ui__shot">
              <span className="ui__cap">Before</span>
              <span className="ui__page">
                <i className="ui__ln" />
                <i className="ui__ln ui__ln--s" />
                <i className="ui__btn" />
              </span>
            </div>
            <div className="ui__shot">
              <span className="ui__cap">After</span>
              <span className="ui__page">
                <i className="ui__ln" />
                <i className="ui__ln ui__ln--s" />
                <i className="ui__btn ui__btn--moved" />
                <i className="ui__diff">
                  <b>+4px</b>
                </i>
              </span>
            </div>
          </div>
          <div className="ui__foot">
            <span className="ui__stats">
              <b>3</b> ways to install <b>1,100+</b> tests
            </span>
            <span className="ui__ok">Approve</span>
          </div>
        </div>
      </div>

      <div className="scr__scan" />

      <div className="scr__term">
        <p>
          <span className="scr__mark">$</span> pnpm release
        </p>
        <p className="scr__type">
          <span className="scr__ok">✓ deployed</span> v1.1.0 · npm · docker · action
          <span className="scr__cover" />
        </p>
      </div>
    </div>
  );
}
