import useAiRecruitment from "../AiRecuritment/hook/useAiRecruitment";
function AiRecruitmentContent() {
  useAiRecruitment();
  return (
    <>
      <main className="page-wrap">
        <div className="container">
          <div className="page-head reveal-up">
            <div className="aiheading">
              <h1 className="page-title-large">AI-powered hiring tools</h1>
              <p className="page-sub">
                Use AI tools to create job descriptions, review applicants,
                prepare interviews, and improve your hiring workflow.
              </p>
            </div>
            <span className="ai-badge">● AI Hiring Tools</span>
          </div>

          <div className="features-grid">
            <div
              className="feature-card job-description-card reveal-up delay-1"
              id="job-description-generator"
            >
              <div className="feature-head">
                <h2 className="feature-title">AI Job Description Generator</h2>
                <div className="feature-icon">✍️</div>
              </div>
              <p className="feature-text">
                Create a role-specific draft with AI, review every section, and
                continue to the existing job posting form.
              </p>
              <div className="job-description-input-grid">
                <div className="job-description-field-wide">
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionTitle"
                  >
                    Job Title *
                  </label>
                  <input
                    className="screening-select"
                    id="jobDescriptionTitle"
                    type="text"
                    maxLength="150"
                    required
                    placeholder="e.g. Full Stack Developer"
                  />
                </div>
                <div>
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionDepartment"
                  >
                    Department (optional)
                  </label>
                  <input
                    className="screening-select"
                    id="jobDescriptionDepartment"
                    type="text"
                    maxLength="100"
                    placeholder="e.g. Engineering"
                  />
                </div>
                <div>
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionExperience"
                  >
                    Experience level (optional)
                  </label>
                  <input
                    className="screening-select"
                    id="jobDescriptionExperience"
                    type="text"
                    maxLength="100"
                    placeholder="e.g. Mid-level or 3–5 years"
                  />
                </div>
                <div>
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionEmploymentType"
                  >
                    Employment type (optional)
                  </label>
                  <select
                    className="screening-select"
                    id="jobDescriptionEmploymentType"
                  >
                    <option value="">Select employment type</option>
                    <option value="full_time">Full-time</option>
                    <option value="part_time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
                <div>
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionLocation"
                  >
                    Location (optional)
                  </label>
                  <input
                    className="screening-select"
                    id="jobDescriptionLocation"
                    type="text"
                    maxLength="150"
                    placeholder="e.g. Bengaluru or Remote"
                  />
                </div>
                <div className="job-description-field-wide">
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionSkills"
                  >
                    Required skills (optional)
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobDescriptionSkills"
                    rows="3"
                    maxLength="2500"
                    placeholder="Add role-specific skills, separated by commas or lines"
                  ></textarea>
                </div>
                <div className="job-description-field-wide">
                  <label
                    className="screening-label"
                    htmlFor="jobDescriptionDetails"
                  >
                    Additional role details (optional)
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobDescriptionDetails"
                    rows="3"
                    maxLength="2000"
                    placeholder="Add role-specific context for the AI to consider"
                  ></textarea>
                </div>
              </div>
              <div className="feature-actions job-description-actions">
                <button
                  className="btn btn-primary"
                  id="generateJobDescriptionButton"
                  type="button"
                >
                  Generate with AI
                </button>
                <button
                  className="btn btn-outline"
                  id="useJobDescriptionTemplateButton"
                  type="button"
                >
                  Use template
                </button>
                <button
                  className="btn btn-outline"
                  id="continueToPostJobButton"
                  type="button"
                  disabled
                >
                  Continue to Post Job
                </button>
              </div>
              <p
                className="screening-status job-description-status"
                id="jobDescriptionStatus"
                role="status"
                aria-live="polite"
              >
                AI-generated content is a draft. Review each section before
                posting.
              </p>
              <div
                className="job-description-output"
                id="jobDescriptionOutput"
                hidden
              >
                <div className="job-section-editor job-section-wide">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionOverview"
                  >
                    1. Job Overview
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionOverview"
                    data-job-section="overview"
                  ></textarea>
                </div>
                <div className="job-section-editor job-section-wide">
                  <label className="screening-label" htmlFor="jobSectionScope">
                    2. Job Scope
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionScope"
                    data-job-section="scope"
                  ></textarea>
                </div>
                <div className="job-section-editor">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionResponsibilities"
                  >
                    3. Roles and Responsibilities
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionResponsibilities"
                    data-job-section="responsibilities"
                  ></textarea>
                </div>
                <div className="job-section-editor">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionTechnicalSkills"
                  >
                    4. Required Technical Skills
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionTechnicalSkills"
                    data-job-section="requiredTechnicalSkills"
                  ></textarea>
                </div>
                <div className="job-section-editor">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionPreferredSkills"
                  >
                    5. Preferred Skills
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionPreferredSkills"
                    data-job-section="preferredSkills"
                  ></textarea>
                </div>
                <div className="job-section-editor">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionEducation"
                  >
                    6. Educational Qualifications
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionEducation"
                    data-job-section="educationalQualifications"
                  ></textarea>
                </div>
                <div className="job-section-editor">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionExperience"
                  >
                    7. Experience Requirements
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionExperience"
                    data-job-section="experienceRequirements"
                  ></textarea>
                </div>
                <div className="job-section-editor job-section-wide">
                  <label
                    className="screening-label"
                    htmlFor="jobSectionCompetencies"
                  >
                    8. Key Competencies
                  </label>
                  <textarea
                    className="screening-select"
                    id="jobSectionCompetencies"
                    data-job-section="keyCompetencies"
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="feature-card reveal-up delay-2">
              <div className="feature-head">
                <h2 className="feature-title">Candidate Skills Screening</h2>
                <div className="feature-icon">🔍</div>
              </div>
              <p className="feature-text">
                Compare each applicant’s resume and profile with job-specific
                skills, qualifications, and experience requirements.
              </p>
              <p className="screening-note">
                Each application receives an evidence-based score and a
                configurable SELECTED, REJECTED, or REVIEW REQUIRED
                recommendation. Incomplete evidence and borderline scores always
                require recruiter review; recruiters make the final decision.
              </p>
              <label className="screening-label" htmlFor="screenJobSelect">
                Choose one of your active jobs
              </label>
              <select id="screenJobSelect" className="screening-select">
                <option value="">Loading your jobs…</option>
              </select>
              <div className="feature-actions">
                <button
                  className="btn btn-primary"
                  id="runScreeningButton"
                  type="button"
                >
                  Screen candidates
                </button>
              </div>
              <p
                id="screeningStatus"
                className="screening-status"
                role="status"
                aria-live="polite"
              ></p>
              <progress
                id="screeningProgress"
                aria-label="Screening applications"
                hidden
              ></progress>
              <div
                id="screeningResults"
                className="screening-results"
                hidden
              ></div>
            </div>
            <div className="feature-card reveal-up delay-3">
              <div className="feature-head">
                <h2 className="feature-title">
                  AI Interview Question Generator
                </h2>
                <div className="feature-icon">🎤</div>
              </div>
              <p className="feature-text">
                Get tailored technical and behavioral questions per role and
                seniority, aligned with your job requirements.
              </p>
              <div className="feature-actions">
                <button className="btn btn-primary">Generate questions</button>
                <button className="btn btn-outline">Question bank</button>
              </div>
            </div>
            <div className="feature-card reveal-up delay-4">
              <div className="feature-head">
                <h2 className="feature-title">AI Skill Gap Analysis</h2>
                <div className="feature-icon">🧩</div>
              </div>
              <p className="feature-text">
                Compare candidate skills against role requirements and see
                missing competencies and training suggestions.
              </p>
              <div className="feature-actions">
                <button className="btn btn-primary">Analyze skills</button>
                <button className="btn btn-outline">View gaps</button>
              </div>
            </div>
            <div className="feature-card reveal-up delay-3">
              <div className="feature-head">
                <h2 className="feature-title">AI Diversity & Bias Check</h2>
                <div className="feature-icon">⚖️</div>
              </div>
              <p className="feature-text">
                Scan job descriptions and screening rules for biased language
                and get inclusive alternatives.
              </p>
              <div className="feature-actions">
                <button className="btn btn-primary">Check JD</button>
                <button className="btn btn-outline">Guidelines</button>
              </div>
            </div>

            <div className="feature-card reveal-up delay-4">
              <div className="feature-head">
                <h2 className="feature-title">AI Time-to-Hire Optimizer</h2>
                <div className="feature-icon">⏱</div>
              </div>
              <p className="feature-text">
                Get recommendations to reduce time-to-hire: automation
                opportunities, bottleneck alerts, and workflow tweaks.
              </p>
              <div className="feature-actions">
                <button className="btn btn-primary">Optimize now</button>
                <button className="btn btn-outline">View insights</button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

export default AiRecruitmentContent;

//import useAiRecruitment from "../../hooks/useAiRecruitment";

// function AiRecruitmentContent() {
//   useAiRecruitment();

//   return (
//     <>
//       <main className="page-wrap">
//         <div className="container">
//           <div className="page-head reveal-up">
//             <div>
//               <h1 className="page-title-large">AI-powered hiring tools</h1>
//               <p className="page-sub">
//                 Use AI tools to create job descriptions, review applicants,
//                 prepare interviews, and improve your hiring workflow.
//               </p>
//             </div>
//             <span className="ai-badge">● AI Hiring Tools</span>
//           </div>

//           <div className="features-grid">
//             <div
//               className="feature-card job-description-card reveal-up delay-1"
//               id="job-description-generator"
//             >
//               <div className="feature-head">
//                 <h2 className="feature-title">AI Job Description Generator</h2>
//                 <div className="feature-icon">✍️</div>
//               </div>
//               <p className="feature-text">
//                 Create a role-specific draft with AI, review every section, and
//                 continue to the existing job posting form.
//               </p>
//               <div className="job-description-input-grid">
//                 <div className="job-description-field-wide">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionTitle"
//                   >
//                     Job Title *
//                   </label>
//                   <input
//                     className="screening-select"
//                     id="jobDescriptionTitle"
//                     type="text"
//                     maxLength={150}
//                     required
//                     placeholder="e.g. Full Stack Developer"
//                   />
//                 </div>
//                 <div>
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionDepartment"
//                   >
//                     Department (optional)
//                   </label>
//                   <input
//                     className="screening-select"
//                     id="jobDescriptionDepartment"
//                     type="text"
//                     maxLength={100}
//                     placeholder="e.g. Engineering"
//                   />
//                 </div>
//                 <div>
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionExperience"
//                   >
//                     Experience level (optional)
//                   </label>
//                   <input
//                     className="screening-select"
//                     id="jobDescriptionExperience"
//                     type="text"
//                     maxLength={100}
//                     placeholder="e.g. Mid-level or 3–5 years"
//                   />
//                 </div>
//                 <div>
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionEmploymentType"
//                   >
//                     Employment type (optional)
//                   </label>
//                   <select
//                     className="screening-select"
//                     id="jobDescriptionEmploymentType"
//                   >
//                     <option value="">Select employment type</option>
//                     <option value="full_time">Full-time</option>
//                     <option value="part_time">Part-time</option>
//                     <option value="contract">Contract</option>
//                     <option value="internship">Internship</option>
//                   </select>
//                 </div>
//                 <div>
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionLocation"
//                   >
//                     Location (optional)
//                   </label>
//                   <input
//                     className="screening-select"
//                     id="jobDescriptionLocation"
//                     type="text"
//                     maxLength={150}
//                     placeholder="e.g. Bengaluru or Remote"
//                   />
//                 </div>
//                 <div className="job-description-field-wide">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionSkills"
//                   >
//                     Required skills (optional)
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobDescriptionSkills"
//                     rows={3}
//                     maxLength={2500}
//                     placeholder="Add role-specific skills, separated by commas or lines"
//                   ></textarea>
//                 </div>
//                 <div className="job-description-field-wide">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobDescriptionDetails"
//                   >
//                     Additional role details (optional)
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobDescriptionDetails"
//                     rows={3}
//                     maxLength={2000}
//                     placeholder="Add role-specific context for the AI to consider"
//                   ></textarea>
//                 </div>
//               </div>
//               <div className="feature-actions job-description-actions">
//                 <button
//                   className="btn btn-primary"
//                   id="generateJobDescriptionButton"
//                   type="button"
//                 >
//                   Generate with AI
//                 </button>
//                 <button
//                   className="btn btn-outline"
//                   id="useJobDescriptionTemplateButton"
//                   type="button"
//                 >
//                   Use template
//                 </button>
//                 <button
//                   className="btn btn-outline"
//                   id="continueToPostJobButton"
//                   type="button"
//                   disabled
//                 >
//                   Continue to Post Job
//                 </button>
//               </div>
//               <p
//                 className="screening-status job-description-status"
//                 id="jobDescriptionStatus"
//                 role="status"
//                 aria-live="polite"
//               >
//                 AI-generated content is a draft. Review each section before
//                 posting.
//               </p>
//               <div
//                 className="job-description-output"
//                 id="jobDescriptionOutput"
//                 hidden
//               >
//                 <div className="job-section-editor job-section-wide">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionOverview"
//                   >
//                     1. Job Overview
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionOverview"
//                     data-job-section="overview"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor job-section-wide">
//                   <label className="screening-label" htmlFor="jobSectionScope">
//                     2. Job Scope
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionScope"
//                     data-job-section="scope"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionResponsibilities"
//                   >
//                     3. Roles and Responsibilities
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionResponsibilities"
//                     data-job-section="responsibilities"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionTechnicalSkills"
//                   >
//                     4. Required Technical Skills
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionTechnicalSkills"
//                     data-job-section="requiredTechnicalSkills"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionPreferredSkills"
//                   >
//                     5. Preferred Skills
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionPreferredSkills"
//                     data-job-section="preferredSkills"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionEducation"
//                   >
//                     6. Educational Qualifications
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionEducation"
//                     data-job-section="educationalQualifications"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionExperience"
//                   >
//                     7. Experience Requirements
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionExperience"
//                     data-job-section="experienceRequirements"
//                   ></textarea>
//                 </div>
//                 <div className="job-section-editor job-section-wide">
//                   <label
//                     className="screening-label"
//                     htmlFor="jobSectionCompetencies"
//                   >
//                     8. Key Competencies
//                   </label>
//                   <textarea
//                     className="screening-select"
//                     id="jobSectionCompetencies"
//                     data-job-section="keyCompetencies"
//                   ></textarea>
//                 </div>
//               </div>
//             </div>

//             <div className="feature-card reveal-up delay-2">
//               <div className="feature-head">
//                 <h2 className="feature-title">Candidate Skills Screening</h2>
//                 <div className="feature-icon">🔍</div>
//               </div>
//               <p className="feature-text">
//                 Compare each applicant’s resume and profile with job-specific
//                 skills, qualifications, and experience requirements.
//               </p>
//               <p className="screening-note">
//                 Each application receives an evidence-based score and a
//                 configurable SELECTED, REJECTED, or REVIEW REQUIRED
//                 recommendation. Incomplete evidence and borderline scores always
//                 require recruiter review; recruiters make the final decision.
//               </p>
//               <label className="screening-label" htmlFor="screenJobSelect">
//                 Choose one of your active jobs
//               </label>
//               <select id="screenJobSelect" className="screening-select">
//                 <option value="">Loading your jobs…</option>
//               </select>
//               <div className="feature-actions">
//                 <button
//                   className="btn btn-primary"
//                   id="runScreeningButton"
//                   type="button"
//                 >
//                   Screen candidates
//                 </button>
//               </div>
//               <p
//                 id="screeningStatus"
//                 className="screening-status"
//                 role="status"
//                 aria-live="polite"
//               ></p>
//               <progress
//                 id="screeningProgress"
//                 aria-label="Screening applications"
//                 hidden
//               />
//               <div
//                 id="screeningResults"
//                 className="screening-results"
//                 hidden
//               ></div>
//             </div>

//             <div className="feature-card reveal-up delay-3">
//               <div className="feature-head">
//                 <h2 className="feature-title">
//                   AI Interview Question Generator
//                 </h2>
//                 <div className="feature-icon">🎤</div>
//               </div>
//               <p className="feature-text">
//                 Get tailored technical and behavioral questions per role and
//                 seniority, aligned with your job requirements.
//               </p>
//               <div className="feature-actions">
//                 <button className="btn btn-primary">Generate questions</button>
//                 <button className="btn btn-outline">Question bank</button>
//               </div>
//             </div>

//             <div className="feature-card reveal-up delay-4">
//               <div className="feature-head">
//                 <h2 className="feature-title">AI Skill Gap Analysis</h2>
//                 <div className="feature-icon">🧩</div>
//               </div>
//               <p className="feature-text">
//                 Compare candidate skills against role requirements and see
//                 missing competencies and training suggestions.
//               </p>
//               <div className="feature-actions">
//                 <button className="btn btn-primary">Analyze skills</button>
//                 <button className="btn btn-outline">View gaps</button>
//               </div>
//             </div>

//             <div className="feature-card reveal-up delay-3">
//               <div className="feature-head">
//                 <h2 className="feature-title">AI Diversity & Bias Check</h2>
//                 <div className="feature-icon">⚖️</div>
//               </div>
//               <p className="feature-text">
//                 Scan job descriptions and screening rules for biased language
//                 and get inclusive alternatives.
//               </p>
//               <div className="feature-actions">
//                 <button className="btn btn-primary">Check JD</button>
//                 <button className="btn btn-outline">Guidelines</button>
//               </div>
//             </div>

//             <div className="feature-card reveal-up delay-4">
//               <div className="feature-head">
//                 <h2 className="feature-title">AI Time-to-Hire Optimizer</h2>
//                 <div className="feature-icon">⏱</div>
//               </div>
//               <p className="feature-text">
//                 Get recommendations to reduce time-to-hire: automation
//                 opportunities, bottleneck alerts, and workflow tweaks.
//               </p>
//               <div className="feature-actions">
//                 <button className="btn btn-primary">Optimize now</button>
//                 <button className="btn btn-outline">View insights</button>
//               </div>
//             </div>
//           </div>
//         </div>
//       </main>
//     </>
//   );
// }

// export default AiRecruitmentContent;
