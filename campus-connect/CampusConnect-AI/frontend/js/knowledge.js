/*
 * CampusConnect AI — Knowledge Base
 * ---------------------------------------------------------------------------
 * This file holds ALL the content the chatbot can talk about:
 *   - categories      : the six topic areas shown in the UI
 *   - sampleQuestions : suggested questions (each one is tested to resolve to
 *                       the intent named in its `intent` field)
 *   - intents         : keyword lists + the structured response for each intent
 *
 * IMPORTANT — about the content:
 * No college-specific facts, dates, fees, faculty names or policies are invented
 * here. Everything is either (a) general guidance that is common across
 * engineering colleges, or (b) clearly labelled illustrative sample data.
 * Every answer tells the student to verify official details with the college.
 *
 * Keyword format:  "phrase"  or  "phrase:weight"   (default weight = 2)
 * The engine stems both the user's text and these keywords, so "exams",
 * "exam" and "Exams?" all match the keyword "exam".
 */
(function (root) {
  "use strict";

  var VERIFY = "Please verify exact details with the official college office or website.";

  var KB = {
    meta: {
      name: "CampusConnect AI",
      tagline: "Smart College Assistant",
      version: "1.0.0"
    },

    closing: "Is there anything else I can help you with?",

    labels: {
      general: "General guidance",
      sample: "Illustrative sample data"
    },

    welcome: {
      title: "Welcome to CampusConnect AI",
      intro:
        "I'm your smart college assistant. Ask me about admissions, examinations, departments, " +
        "events, campus facilities or everyday student questions. You can type below or pick a suggestion.",
      note:
        "Answers are general guidance or clearly labelled sample data. Always confirm official details with your college."
    },

    categories: [
      { id: "admission", label: "Admission", icon: "admission", starter: "Tell me about admissions" },
      { id: "exam", label: "Examinations", icon: "exam", starter: "Tell me about examinations" },
      { id: "department", label: "Departments", icon: "department", starter: "What engineering departments are available?" },
      { id: "events", label: "Events", icon: "events", starter: "Tell me about college events" },
      { id: "facilities", label: "Campus facilities", icon: "facilities", starter: "Tell me about campus facilities" },
      { id: "faq", label: "Student FAQs", icon: "faq", starter: "Show me student FAQs" }
    ],

    // The six cards on the welcome screen (one per category).
    welcomeQuestions: [
      { category: "admission", text: "How can I apply for admission?" },
      { category: "exam", text: "How do semester examinations work?" },
      { category: "department", text: "What engineering departments are available?" },
      { category: "events", text: "Tell me about college events" },
      { category: "facilities", text: "Does the college have a library?" },
      { category: "faq", text: "What is the attendance requirement?" }
    ],

    // 23 sample questions across all categories. Each is verified by the unit tests.
    sampleQuestions: [
      { category: "admission", text: "How can I apply for admission?", intent: "admission_process" },
      { category: "admission", text: "What documents are required for admission?", intent: "admission_documents" },
      { category: "admission", text: "Who is eligible to apply?", intent: "admission_eligibility" },

      { category: "exam", text: "How do semester examinations work?", intent: "exam_semester" },
      { category: "exam", text: "How can I check my results?", intent: "exam_results" },
      { category: "exam", text: "What are internal assessments?", intent: "exam_internal" },
      { category: "exam", text: "What if I fail a subject?", intent: "exam_revaluation" },

      { category: "department", text: "What engineering departments are available?", intent: "dept_general" },
      { category: "department", text: "Tell me about Computer Engineering", intent: "dept_computer" },
      { category: "department", text: "Which branch should I choose?", intent: "dept_choose" },

      { category: "events", text: "Tell me about college events", intent: "events_general" },
      { category: "events", text: "How can I participate in workshops?", intent: "events_participate" },
      { category: "events", text: "Which student clubs can I join?", intent: "events_clubs" },

      { category: "facilities", text: "Does the college have a library?", intent: "facilities_library" },
      { category: "facilities", text: "Are laboratories available?", intent: "facilities_labs" },
      { category: "facilities", text: "Is there a canteen on campus?", intent: "facilities_canteen" },
      { category: "facilities", text: "What sports facilities are there?", intent: "facilities_sports" },

      { category: "faq", text: "What is the attendance requirement?", intent: "faq_attendance" },
      { category: "faq", text: "How do assignments work?", intent: "faq_assignments" },
      { category: "faq", text: "How can I get academic support?", intent: "faq_academic_support" },
      { category: "faq", text: "Where do I get a bonafide certificate?", intent: "faq_student_services" },
      { category: "faq", text: "How do I contact the college office?", intent: "faq_contact" },
      { category: "faq", text: "Does the college provide placement support?", intent: "faq_placement" }
    ],

    fallback: {
      variants: [
        "I'm sorry, I couldn't match that to a topic I know about. I can help with college-related questions in the areas below.",
        "Hmm, that one is outside what I can answer right now. I'm built for college information, so try one of these topics."
      ],
      repeated:
        "I still couldn't find a match. Tapping one of the suggestions below is the quickest way to get a useful answer.",
      chips: [
        "How can I apply for admission?",
        "How do semester examinations work?",
        "What engineering departments are available?",
        "Tell me about college events"
      ]
    },

    intents: [
      /* ====================== ADMISSION ====================== */
      {
        id: "admission_process",
        category: "admission",
        keywords: [
          "apply:4", "how to apply:5", "how can i apply:5", "apply for admission:6", "application:3",
          "admission process:6", "admission procedure:6", "how to get admission:6", "procedure:2",
          "registration:2", "steps:1", "process:1", "how to join:2"
        ],
        response: {
          label: "general",
          title: "How to apply for admission",
          intro: "Engineering admission usually follows these general steps. The exact process depends on the college, region and year.",
          sections: [
            {
              ordered: true,
              items: [
                "Check the eligibility criteria for your chosen programme.",
                "Appear for the entrance examination required for your region or institution.",
                "Register on the official admission portal when applications open.",
                "Fill in the application form and upload the required documents.",
                "Take part in the merit list, counselling or seat allotment round.",
                "Attend document verification at the allotted college.",
                "Pay the fees and confirm your admission."
              ]
            }
          ],
          note: VERIFY,
          chips: ["What documents are required for admission?", "Who is eligible to apply?", "What are the admission fees?"]
        },
        more: {
          label: "general",
          title: "Admission tips",
          intro: "A few habits that make the admission process smoother:",
          sections: [
            {
              items: [
                "Follow only the official website and notice board for announcements.",
                "Keep scanned copies and photocopies of every document ready.",
                "Note each deadline in your calendar as soon as it is published.",
                "Never pay anyone for a \"guaranteed seat\". Use the official payment channels only."
              ]
            }
          ],
          note: VERIFY,
          chips: ["What documents are required for admission?", "When are the admission dates?"]
        }
      },
      {
        id: "admission_eligibility",
        category: "admission",
        keywords: [
          "eligibility:5", "eligible:5", "who can apply:6", "criteria:4", "qualification:3", "qualify:3",
          "minimum marks:4", "percentage:2", "admission requirement:5", "entrance exam:3", "entrance:2",
          "cutoff:3", "cut off:3", "merit:2", "jee:3", "cet:3", "12th:3", "hsc:2", "diploma:2",
          "lateral entry:4", "direct second year:4"
        ],
        response: {
          label: "general",
          title: "Admission eligibility",
          intro: "Eligibility rules are set by the regulating authority and the college. Typical requirements for a first-year engineering programme are:",
          sections: [
            {
              items: [
                "Completed higher secondary education (Class 12 or equivalent) with Physics and Mathematics.",
                "A third subject such as Chemistry, Computer Science or a technical vocational subject, as per the rules.",
                "A minimum aggregate percentage in the qualifying examination.",
                "A valid score in the entrance examination accepted for the admission round.",
                "Diploma holders may be eligible for direct second-year entry (lateral entry), subject to the rules."
              ]
            }
          ],
          note: "Cut-offs and minimum marks change every year. " + VERIFY,
          chips: ["How can I apply for admission?", "What documents are required for admission?"]
        }
      },
      {
        id: "admission_documents",
        category: "admission",
        keywords: [
          "document:4", "what document:5", "documents required:6", "documents needed:6", "required documents:6",
          "checklist:3", "certificate:2", "marksheet:2", "id proof:3", "photo:2", "what to bring:4",
          "what do i need to bring:5", "transfer certificate:4", "leaving certificate:4", "domicile:3",
          "category certificate:3", "papers:1", "what papers:5", "need to carry:4", "what to carry:4", "verification:2"
        ],
        response: {
          label: "general",
          title: "Documents usually required for admission",
          intro: "Keep both original documents and photocopies ready. A typical checklist looks like this:",
          sections: [
            {
              items: [
                "Class 10 and Class 12 mark sheets and passing certificates.",
                "Entrance examination score card or admit card.",
                "Leaving or transfer certificate from the last institution.",
                "Government photo ID proof (for example an Aadhaar card, passport or voter ID).",
                "Recent passport-size photographs.",
                "Domicile, category or income certificates, where applicable.",
                "Gap certificate or migration certificate, where applicable."
              ]
            }
          ],
          note: "This is a typical list, not the official one. " + VERIFY,
          chips: ["How can I apply for admission?", "Who is eligible to apply?"]
        },
        more: {
          label: "general",
          title: "Preparing your documents",
          intro: "Some practical tips before verification day:",
          sections: [
            {
              items: [
                "Arrange the documents in the same order as the official checklist.",
                "Check that names and dates match across every document.",
                "If a certificate is still being processed, carry the application receipt and ask the college what is accepted.",
                "Carry a few extra photographs and a pen."
              ]
            }
          ],
          note: VERIFY,
          chips: ["How can I apply for admission?"]
        }
      },
      {
        id: "admission_fees",
        category: "admission",
        keywords: [
          "fee:4", "tuition:4", "fee structure:5", "fee waiver:3", "cost:2", "how much:2", "payment:2", "pay:2",
          "charges:3", "installment:3"
        ],
        response: {
          label: "general",
          title: "Admission fees",
          intro: "I don't have official fee figures, so I won't guess any. Fees depend on the programme, admission category and academic year.",
          sections: [
            {
              heading: "Where to find the correct fee details",
              items: [
                "The admission brochure or prospectus.",
                "The fee notice on the official college website.",
                "The college accounts or admission office.",
                "Scholarship and fee-waiver schemes, which are handled by the student services section."
              ]
            }
          ],
          note: "Pay fees only through the official channels. " + VERIFY,
          chips: ["How can I apply for admission?", "Where can I find scholarship information?"]
        }
      },
      {
        id: "admission_dates",
        category: "admission",
        keywords: [
          "last date:5", "deadline:2", "admission date:5", "admission open:4", "when does admission:6",
          "intake:3", "cap round:5", "counselling round:5", "when can i apply:6", "when do applications:6"
        ],
        response: {
          label: "general",
          title: "Admission dates and deadlines",
          intro: "Admission dates change every year, and I don't invent official dates. Here is how to find the current ones:",
          sections: [
            {
              items: [
                "Check the admission section of the official college website.",
                "Look at the admission notice board or brochure.",
                "Follow the official social media pages of the college.",
                "Call or visit the admission helpdesk during office hours."
              ]
            }
          ],
          note: VERIFY,
          chips: ["How can I apply for admission?", "How do I contact the college office?"]
        }
      },
      {
        id: "admission_general",
        category: "admission",
        keywords: ["admission:3", "enroll:3", "enrollment:3", "enrolment:3", "get into:2", "new student:2", "prospective:2", "join the college:4"],
        response: {
          label: "general",
          title: "Admission assistance",
          intro: "I can walk you through the main parts of admission. Which one do you need?",
          sections: [
            {
              items: [
                "The application procedure, step by step.",
                "Eligibility and entrance examinations.",
                "Documents required for verification.",
                "Fees and where to find official fee details.",
                "Where to look for admission dates."
              ]
            }
          ],
          note: "Admission rules differ between colleges and years. " + VERIFY,
          chips: [
            "How can I apply for admission?",
            "What documents are required for admission?",
            "Who is eligible to apply?",
            "What are the admission fees?"
          ]
        }
      },

      /* ====================== EXAMINATIONS ====================== */
      {
        id: "exam_semester",
        category: "exam",
        keywords: [
          "semester examination:6", "semester exam:6", "end semester:5", "end sem:5", "semester:3", "term exam:4",
          "final exam:4", "university exam:5", "theory exam:4", "how do exams work:6", "how do examinations work:6"
        ],
        response: {
          label: "general",
          title: "How semester examinations work",
          intro: "Semester examinations are the main written assessments held at the end of each semester.",
          sections: [
            {
              heading: "Typical flow",
              ordered: true,
              items: [
                "The exam cell publishes the timetable and hall-ticket details.",
                "You must meet the minimum attendance and fee requirements to be allowed to appear.",
                "Theory papers are written in the examination hall. Practical or oral exams are usually held in the labs.",
                "Your final marks are normally a combination of internal assessment and semester exam marks.",
                "Results are published on the official portal after evaluation."
              ]
            }
          ],
          note: "Dates, marking schemes and passing rules are set by the college or university. " + VERIFY,
          chips: ["What are internal assessments?", "How can I check my results?", "What if I fail a subject?"]
        },
        more: {
          label: "general",
          title: "Exam day checklist",
          intro: "Simple habits that avoid last-minute trouble:",
          sections: [
            {
              items: [
                "Carry your hall ticket and college ID card.",
                "Reach the centre well before the reporting time.",
                "Read the instructions on the question paper before you start.",
                "Do not carry mobile phones or notes into the hall unless the rules allow it."
              ]
            }
          ],
          note: VERIFY,
          chips: ["Where do I find the exam timetable and hall ticket?", "How can I check my results?"]
        }
      },
      {
        id: "exam_internal",
        category: "exam",
        keywords: [
          "internal assessment:6", "internal:4", "internal marks:5", "class test:5", "unit test:4", "mid sem:5",
          "midsem:5", "mid semester:5", "mid term:4", "continuous assessment:6", "practical:3", "viva:3", "oral:2",
          "assessment:3", "quiz:2", "lab journal:4"
        ],
        response: {
          label: "general",
          title: "Internal assessments",
          intro: "Internal assessment (also called continuous assessment) is marked by your own college during the semester and counts towards your final result.",
          sections: [
            {
              heading: "Common components",
              items: [
                "Class tests, unit tests or a mid-semester examination.",
                "Assignments, quizzes and mini projects.",
                "Laboratory work, journals and practical or viva sessions.",
                "Attendance and class participation, in some schemes."
              ]
            }
          ],
          note: "The weightage of each component differs by programme. " + VERIFY,
          chips: ["How do semester examinations work?", "How do assignments work?"]
        }
      },
      {
        id: "exam_results",
        category: "exam",
        keywords: [
          "result:5", "check my result:7", "marks:3", "marksheet:4", "grade card:5", "scorecard:4", "cgpa:5",
          "sgpa:5", "gpa:4", "grade:2", "grading:3", "declared:3", "passing marks:4", "how is it graded:4"
        ],
        response: {
          label: "general",
          title: "Checking your results",
          intro: "Results are published by the exam cell or the affiliating university after evaluation. I can't look up personal results, but here is the usual way to check them:",
          sections: [
            {
              ordered: true,
              items: [
                "Open the official examination or results page announced by your college or university.",
                "Select your programme, semester and exam session.",
                "Enter your seat number or roll number and any other detail asked.",
                "View and download the mark sheet, and keep a copy."
              ]
            },
            {
              heading: "Good to know",
              items: [
                "SGPA is your grade-point average for one semester, and CGPA is the cumulative average across semesters.",
                "If a mark looks wrong, contact the exam cell within the notified window."
              ]
            }
          ],
          note: VERIFY,
          chips: ["What if I fail a subject?", "How do semester examinations work?"]
        },
        more: {
          label: "general",
          title: "After the results",
          intro: "What you can do once results are out:",
          sections: [
            {
              items: [
                "Download and save the provisional mark sheet.",
                "Check every subject code, mark and credit for errors.",
                "Apply for verification or revaluation if the rules allow and you need it.",
                "Plan backlog subjects for the next exam cycle."
              ]
            }
          ],
          note: VERIFY,
          chips: ["What if I fail a subject?"]
        }
      },
      {
        id: "exam_revaluation",
        category: "exam",
        keywords: [
          "revaluation:6", "re evaluation:6", "reevaluation:6", "recheck:5", "rechecking:5",
          "verification of marks:6", "photocopy:5", "backlog:6", "atkt:6", "supplementary:6", "retake:4",
          "reexam:4", "re exam:4", "failed:4", "fail:3", "kt:3", "improvement:3", "arrears:5"
        ],
        response: {
          label: "general",
          title: "Backlogs, revaluation and re-exams",
          intro: "Failing a subject is not the end of the road. Most institutions offer these options:",
          sections: [
            {
              items: [
                "Re-attempt the subject in the next exam cycle (often called a backlog, supplementary or ATKT exam).",
                "Apply for verification or revaluation of your answer sheet within the notified time and on payment of the prescribed fee.",
                "Ask your faculty advisor or the exam cell how failed subjects affect promotion to the next year.",
                "Use academic support such as doubt sessions before re-appearing."
              ]
            }
          ],
          note: "Rules such as the number of attempts and promotion criteria are institution-specific. " + VERIFY,
          chips: ["How can I get academic support?", "How can I check my results?"]
        }
      },
      {
        id: "exam_timetable",
        category: "exam",
        keywords: [
          "timetable:5", "time table:5", "date sheet:5", "datesheet:5", "hall ticket:6", "admit card:6",
          "exam schedule:6", "exam date:6", "when are exams:6", "when is the exam:6", "schedule:2", "exam center:4"
        ],
        response: {
          label: "general",
          title: "Timetables and hall tickets",
          intro: "I don't have official dates, so I won't invent any. Class timetables and exam schedules are published by the college.",
          sections: [
            {
              heading: "Where to find them",
              items: [
                "The department notice board and the official college website.",
                "The student portal or learning management system, if your college uses one.",
                "The exam cell, which also issues hall tickets before each exam."
              ]
            }
          ],
          note: VERIFY,
          chips: ["How do semester examinations work?", "How do I contact the college office?"]
        }
      },
      {
        id: "exam_general",
        category: "exam",
        keywords: [
          "exam:3", "examination:3", "test:1", "exam pattern:4", "exam system:4", "exam procedure:5",
          "examination procedure:5", "exam rules:4", "paper:1"
        ],
        response: {
          label: "general",
          title: "Examination assistance",
          intro: "Most engineering colleges assess students in three connected ways:",
          sections: [
            {
              items: [
                "Internal assessments during the semester, such as class tests, assignments and lab work.",
                "Semester examinations at the end of each semester.",
                "Results, followed by options such as revaluation or re-exams if needed."
              ]
            }
          ],
          note: "I give general guidance only and never official exam dates. " + VERIFY,
          chips: [
            "What are internal assessments?",
            "How do semester examinations work?",
            "How can I check my results?",
            "What if I fail a subject?"
          ]
        }
      },

      /* ====================== DEPARTMENTS ====================== */
      {
        id: "dept_computer",
        category: "department",
        keywords: [
          "computer engineering:6", "computer science:6", "cse:6", "information technology:6", "it department:5",
          "software:3", "artificial intelligence:6", "machine learning:5", "data science:6", "aiml:6",
          "ai and ds:5", "aids:5", "cyber security:5", "computer:2", "ai:3"
        ],
        response: {
          label: "sample",
          title: "Computer and IT-related branches",
          intro: "These branches focus on software, data and intelligent systems. Names vary between colleges, for example Computer Engineering, Information Technology, or AI and Data Science.",
          sections: [
            {
              heading: "Typical subjects",
              items: [
                "Programming, data structures and algorithms.",
                "Database management systems and operating systems.",
                "Computer networks and software engineering.",
                "Artificial intelligence and machine learning, in AI-focused branches."
              ]
            },
            {
              heading: "Typical career directions",
              items: ["Software development, data analysis, cloud and DevOps, cyber security, AI engineering."]
            }
          ],
          note: "Not every college offers every branch. " + VERIFY,
          chips: ["Which branch should I choose?", "What engineering departments are available?"]
        }
      },
      {
        id: "dept_core",
        category: "department",
        keywords: [
          "mechanical:6", "civil:6", "electrical:6", "electronics:6", "e and tc:6", "entc:6",
          "telecommunication:6", "chemical:5", "instrumentation:5", "core branch:5", "automobile:4"
        ],
        response: {
          label: "sample",
          title: "Core engineering branches",
          intro: "Core branches build on classical engineering fundamentals. Examples of what each one studies:",
          sections: [
            {
              items: [
                "Mechanical: machines, thermodynamics, manufacturing and design.",
                "Civil: structures, surveying, construction and transport systems.",
                "Electrical: power systems, electrical machines and control.",
                "Electronics and Telecommunication: circuits, communication systems and embedded systems.",
                "Chemical and Instrumentation: process engineering, measurement and automation."
              ]
            }
          ],
          note: "Availability depends on the college. " + VERIFY,
          chips: ["Which branch should I choose?", "What engineering departments are available?"]
        }
      },
      {
        id: "dept_choose",
        category: "department",
        keywords: [
          "which branch:6", "choose a branch:6", "choose branch:6", "best branch:6", "how to choose:4",
          "branch selection:6", "branch change:5", "scope:3", "career scope:5", "which department:6",
          "better branch:5", "what should i choose:5"
        ],
        response: {
          label: "general",
          title: "Choosing a branch",
          intro: "There is no single best branch. A good choice balances interest, strengths and goals.",
          sections: [
            {
              items: [
                "Think about which subjects you genuinely enjoy: coding, circuits, machines, structures or something else.",
                "Read the syllabus of each branch, not just its popularity.",
                "Check which branches your target colleges offer and how their labs look.",
                "Talk to seniors and faculty advisors about day-to-day work in each branch.",
                "Remember that skills, projects and internships often matter as much as the branch name."
              ]
            }
          ],
          note: "Branch-change rules, if any, differ by college. " + VERIFY,
          chips: ["What engineering departments are available?", "Tell me about Computer Engineering"]
        }
      },
      {
        id: "dept_general",
        category: "department",
        keywords: [
          "department:4", "branch:4", "stream:2", "course:2", "programme:3", "program:2", "specialization:3",
          "engineering department:6", "engineering branch:6", "what can i study:5", "specialisation:3"
        ],
        response: {
          label: "sample",
          title: "Engineering departments",
          intro: "These are branches commonly offered by engineering colleges. They are sample data, so your college may offer only some of them.",
          sections: [
            {
              items: [
                "Computer Engineering",
                "Information Technology",
                "Artificial Intelligence and Data Science",
                "Electronics and Telecommunication Engineering",
                "Electrical Engineering",
                "Mechanical Engineering",
                "Civil Engineering"
              ]
            }
          ],
          note: "Also common: first-year engineering (basic sciences) and specialised branches such as Chemical or Instrumentation. " + VERIFY,
          chips: ["Tell me about Computer Engineering", "Which branch should I choose?", "Tell me about Mechanical Engineering"]
        },
        more: {
          label: "sample",
          title: "Inside a department",
          intro: "Every department usually has the same building blocks:",
          sections: [
            {
              items: [
                "A Head of Department and teaching faculty.",
                "Department laboratories for practical work.",
                "Student associations, workshops and project guidance.",
                "A final-year project and, often, internships."
              ]
            }
          ],
          note: VERIFY,
          chips: ["Are laboratories available?", "Which student clubs can I join?"]
        }
      },

      /* ====================== EVENTS ====================== */
      {
        id: "events_participate",
        category: "events",
        keywords: [
          "participate:5", "participating:5", "participation:5", "take part:5", "register for:4",
          "registration for:4", "sign up:4", "join an event:5", "how to join:3", "volunteer:4",
          "enter the competition:4", "enroll in:3", "workshop:1"
        ],
        response: {
          label: "general",
          title: "How to participate in events and workshops",
          intro: "Joining a college event usually takes only a few steps:",
          sections: [
            {
              ordered: true,
              items: [
                "Watch the notice board, official website and student groups for announcements.",
                "Check the eligibility: year, branch, team size and any registration fee.",
                "Register through the form or the event coordinator before the deadline.",
                "Prepare in advance. Carry your college ID on the day.",
                "Collect your participation certificate afterwards, if one is offered."
              ]
            }
          ],
          note: "Joining a student club is the easiest way to hear about events early. " + VERIFY,
          chips: ["Which student clubs can I join?", "Tell me about college events"]
        },
        more: {
          label: "general",
          title: "Getting more out of events",
          intro: "Some ideas for first-timers:",
          sections: [
            {
              items: [
                "Start with a beginner-friendly workshop to meet people.",
                "Form a team with friends from different branches for hackathons.",
                "Offer to volunteer. It is a great way to learn how events are run."
              ]
            }
          ],
          note: VERIFY,
          chips: ["Which student clubs can I join?"]
        }
      },
      {
        id: "events_workshops",
        category: "events",
        keywords: [
          "workshop:4", "seminar:4", "webinar:4", "training session:4", "bootcamp:4", "hands on:3",
          "technical activities:4", "technical activity:4", "tech event:3", "guest lecture:3",
          "coding contest:4", "hackathon:4", "conference:3", "certification:2"
        ],
        response: {
          label: "sample",
          title: "Workshops and technical activities",
          intro: "Colleges commonly run technical activities like these. The list below is sample data.",
          sections: [
            {
              items: [
                "Hands-on workshops in programming, web development, IoT, robotics, AI or CAD.",
                "Seminars and guest lectures by faculty and industry experts.",
                "Hackathons and coding contests.",
                "Project exhibitions and paper presentations."
              ]
            }
          ],
          note: "Some sessions are free and some carry a fee. The real calendar is on your college notice board and website.",
          chips: ["How can I participate in workshops?", "Which student clubs can I join?"]
        }
      },
      {
        id: "events_clubs",
        category: "events",
        keywords: [
          "club:5", "student chapter:5", "student council:5", "coding club:6", "robotics club:6", "technical club:6",
          "cultural club:6", "society:2", "committee:2", "extracurricular:4", "extra curricular:4", "join a club:7",
          "nss:3", "ncc:3"
        ],
        response: {
          label: "sample",
          title: "Student clubs and committees",
          intro: "Clubs are the engine behind most college events. Examples of what colleges commonly have (sample data):",
          sections: [
            {
              items: [
                "Technical clubs such as coding, robotics, electronics or AI clubs.",
                "Cultural and arts committees for dance, music and drama.",
                "Sports committees for tournaments and sports day.",
                "Social service and awareness groups.",
                "A student council that represents students."
              ]
            }
          ],
          note: "Club names and membership processes differ by college. Look out for club recruitment drives at the start of the year.",
          chips: ["How can I participate in workshops?", "Tell me about college events"]
        }
      },
      {
        id: "events_general",
        category: "events",
        keywords: [
          "event:4", "college event:6", "fest:4", "festival:4", "activity:3", "celebration:3", "cultural:3",
          "happening:3", "annual day:5", "tech fest:6", "technical event:6", "upcoming:2", "hackathon:3",
          "sports day:8", "guest lecture:4", "competition:3"
        ],
        response: {
          label: "sample",
          title: "College events and activities",
          intro: "Engineering colleges typically run a mix of events through the year. These examples are sample data, not an official calendar:",
          sections: [
            {
              items: [
                "Technical festival with competitions, project displays and hackathons.",
                "Workshops, seminars and guest lectures.",
                "Cultural events and annual day.",
                "Sports day and inter-department tournaments.",
                "Club activities and orientation programmes for new students."
              ]
            }
          ],
          note: "I don't have official event dates. Check the college notice board and website for the real schedule.",
          chips: ["How can I participate in workshops?", "Which student clubs can I join?", "What sports facilities are there?"]
        }
      },

      /* ====================== CAMPUS FACILITIES ====================== */
      {
        id: "facilities_library",
        category: "facilities",
        keywords: [
          "library:6", "book:1", "textbook:3", "reference book:4", "get book:3", "reading room:5", "journals:3", "e resources:4", "digital library:6",
          "borrow:4", "issue books:5", "librarian:5", "study room:3"
        ],
        response: {
          label: "sample",
          title: "Library",
          intro: "Engineering colleges almost always provide a library. A typical one offers the following (sample data, not your college's official list):",
          sections: [
            {
              items: [
                "Textbooks, reference books and previous question papers.",
                "A quiet reading room.",
                "Journals, e-books and other digital resources.",
                "Book borrowing with your college ID card."
              ]
            }
          ],
          note: "Timings, borrowing limits and fines vary. Ask the librarian for the official rules.",
          chips: ["Are laboratories available?", "How can I get academic support?"]
        },
        more: {
          label: "sample",
          title: "Using the library well",
          intro: "Habits that help:",
          sections: [
            {
              items: [
                "Collect your library card in the first weeks of the semester.",
                "Return books on time to avoid late fines.",
                "Use digital resources for research and project work.",
                "Use the reading room before exams for quiet study."
              ]
            }
          ],
          note: "Ask the librarian for the official rules.",
          chips: ["How can I get academic support?"]
        }
      },
      {
        id: "facilities_labs",
        category: "facilities",
        keywords: [
          "lab:6", "laboratory:6", "computer lab:7", "practical lab:6", "equipment:3", "lab facility:7",
          "electronics lab:7"
        ],
        response: {
          label: "sample",
          title: "Laboratories",
          intro: "Engineering colleges provide laboratories for practical work. Typical examples (sample data):",
          sections: [
            {
              items: [
                "Computer labs for programming and software work.",
                "Basic science labs for first-year Physics and Chemistry practicals.",
                "Department labs, such as electronics, electrical machines, mechanical workshop or civil testing labs.",
                "Project and research labs for final-year work."
              ]
            },
            {
              heading: "Good to know",
              items: ["Practical sessions are part of your timetable, and lab journals and viva are usually part of internal assessment."]
            }
          ],
          note: "The exact lab list differs by department. " + VERIFY,
          chips: ["What are internal assessments?", "What engineering departments are available?"]
        }
      },
      {
        id: "facilities_canteen",
        category: "facilities",
        keywords: [
          "canteen:6", "cafeteria:6", "food:4", "mess:4", "lunch:3", "snack:3", "eat:3", "eating:3", "dining:4",
          "refreshment:4", "coffee:3"
        ],
        response: {
          label: "sample",
          title: "Canteen and food",
          intro: "Most campuses have a canteen or cafeteria. Typical features (sample data):",
          sections: [
            {
              items: [
                "Breakfast, lunch and snacks at student-friendly prices.",
                "Seating areas where students meet between lectures.",
                "Hostel mess facilities where a hostel exists."
              ]
            }
          ],
          note: "Menus, prices and timings are set locally. Ask at the canteen or the student office.",
          chips: ["What sports facilities are there?", "Tell me about campus facilities"]
        }
      },
      {
        id: "facilities_sports",
        category: "facilities",
        keywords: [
          "sport:5", "gym:5", "gymnasium:5", "ground:4", "playground:5", "cricket ground:5", "football ground:5",
          "indoor games:5", "outdoor games:5", "fitness:3", "athletics:4", "table tennis:4", "play:2",
          "cricket:1", "football:1", "basketball:1", "badminton:1", "volleyball:1", "swimming:1", "chess:1"
        ],
        response: {
          label: "sample",
          title: "Sports and fitness",
          intro: "Many colleges support sports alongside academics. Typical offerings (sample data):",
          sections: [
            {
              items: [
                "Outdoor grounds for cricket, football and athletics.",
                "Courts for badminton, volleyball or basketball.",
                "Indoor games such as table tennis and chess.",
                "A gym or fitness room, in some colleges.",
                "Inter-department and inter-college tournaments."
              ]
            }
          ],
          note: "Availability depends on the college. Contact the sports department or physical director for details.",
          chips: ["Tell me about college events", "Which student clubs can I join?"]
        }
      },
      {
        id: "facilities_hostel_transport",
        category: "facilities",
        keywords: [
          "hostel:6", "accommodation:5", "dormitory:5", "pg:2", "transport:6", "bus:5", "bus service:6",
          "college bus:6", "commute:3", "parking:4", "shuttle:5", "residence:3"
        ],
        response: {
          label: "general",
          title: "Hostel and transport",
          intro: "Hostel and transport services depend entirely on the college, so I can't confirm what yours offers. Here is what to check:",
          sections: [
            {
              items: [
                "Whether the college has a hostel, its rules, fees and how to apply.",
                "Whether a college bus service covers your area, and the bus pass process.",
                "Parking rules for two-wheelers and cars.",
                "Nearby paying-guest or rental options if no hostel is available."
              ]
            }
          ],
          note: "The student section or hostel office can give accurate details. " + VERIFY,
          chips: ["Where do I get a bonafide certificate?", "How do I contact the college office?"]
        }
      },
      {
        id: "facilities_wifi",
        category: "facilities",
        keywords: ["wifi:6", "wi fi:6", "internet:5", "wireless:5", "hotspot:4", "computer centre:5", "computer center:5"],
        response: {
          label: "general",
          title: "Wi-Fi and computing resources",
          intro: "Many colleges provide campus Wi-Fi and a computer centre. Ask your department or the IT office about:",
          sections: [
            {
              items: [
                "How to get your Wi-Fi login or student account.",
                "Which areas of the campus are covered.",
                "The acceptable use policy for the network.",
                "Access to licensed software and e-learning platforms."
              ]
            }
          ],
          note: VERIFY,
          chips: ["Are laboratories available?", "Does the college have a library?"]
        }
      },
      {
        id: "facilities_general",
        category: "facilities",
        keywords: [
          "facility:3", "campus:3", "infrastructure:4", "amenities:4", "campus facility:6", "what facilities:6",
          "college campus:4", "campus tour:4"
        ],
        response: {
          label: "sample",
          title: "Campus facilities",
          intro: "Engineering campuses commonly include the facilities below (sample data). Choose one to learn more:",
          sections: [
            {
              items: [
                "Library and reading room",
                "Laboratories and computer labs",
                "Canteen or cafeteria",
                "Sports grounds and indoor games",
                "Wi-Fi and computing resources",
                "Hostel and transport, in some colleges",
                "Training and placement cell"
              ]
            }
          ],
          note: "Facilities differ between colleges. " + VERIFY,
          chips: [
            "Does the college have a library?",
            "Are laboratories available?",
            "Is there a canteen on campus?",
            "What sports facilities are there?"
          ]
        }
      },

      /* ====================== STUDENT FAQS ====================== */
      {
        id: "faq_attendance",
        category: "faq",
        keywords: [
          "attendance:6", "attendance requirement:8", "minimum attendance:8", "absent:4", "absence:4",
          "shortage:3", "detained:5", "75 percent:5", "75:3", "bunk:3", "leave:2", "condonation:5", "medical leave:5"
        ],
        response: {
          label: "general",
          title: "Attendance requirement",
          intro: "Colleges and universities set a minimum attendance, and it is commonly around 75 percent of lectures and practicals. Check your own rule book for the exact figure.",
          sections: [
            {
              heading: "Why it matters",
              items: [
                "Students below the minimum may not be allowed to appear for semester examinations.",
                "Some institutions allow condonation with a valid reason, such as a medical certificate."
              ]
            },
            {
              heading: "Tips",
              items: [
                "Track your attendance every week on the college portal or with your class teacher.",
                "Submit leave applications with proof as early as possible.",
                "Remember that theory and practical attendance may be counted separately."
              ]
            }
          ],
          note: "The 75 percent figure is a common benchmark, not your college's official policy. " + VERIFY,
          chips: ["How do semester examinations work?", "How can I get academic support?"]
        },
        more: {
          label: "general",
          title: "If your attendance is running low",
          intro: "Do this early rather than at the end of the semester:",
          sections: [
            {
              items: [
                "Speak to your class teacher or faculty advisor.",
                "Ask what documents are needed for medical or other valid leave.",
                "Plan to attend every remaining lecture and lab.",
                "Ask the college office about its condonation process."
              ]
            }
          ],
          note: VERIFY,
          chips: ["How can I get academic support?"]
        }
      },
      {
        id: "faq_assignments",
        category: "faq",
        keywords: [
          "assignment:6", "submission:3", "submit:2", "homework:5", "journal:4", "mini project:4",
          "project report:4", "late submission:6", "assignment deadline:8", "submission deadline:6", "practical file:5"
        ],
        response: {
          label: "general",
          title: "Assignments and submissions",
          intro: "Assignments are given subject-wise by your faculty and usually count towards internal marks.",
          sections: [
            {
              items: [
                "Types include written assignments, lab journals, mini projects and presentations.",
                "Deadlines are announced by the subject teacher, so note them down immediately.",
                "Submission may be on paper, through a learning portal, or both.",
                "Late submission rules differ, and marks may be reduced.",
                "Work must be your own. Copying or plagiarism can lead to penalties."
              ]
            }
          ],
          note: VERIFY,
          chips: ["What are internal assessments?", "How can I get academic support?"]
        }
      },
      {
        id: "faq_academic_support",
        category: "faq",
        keywords: [
          "academic support:8", "academic help:7", "academic guidance:7", "doubt:4", "tutoring:5", "tutor:5",
          "mentor:5", "mentoring:5", "mentorship:5", "remedial:5", "counselling:4", "counseling:4",
          "study material:6", "notes:3", "how to study:5", "struggling:4", "weak in:4", "faculty:2", "teacher:2",
          "professor:2", "study tips:6", "learning support:6", "guidance:2"
        ],
        response: {
          label: "general",
          title: "Academic support",
          intro: "If a subject feels difficult, there are usually several ways to get help:",
          sections: [
            {
              items: [
                "Ask the subject teacher during or after class, or in doubt-clearing sessions.",
                "Meet your faculty advisor or mentor for guidance.",
                "Join remedial or extra classes if your college runs them.",
                "Use the library and e-resources for books and previous question papers.",
                "Study in groups with classmates and seniors.",
                "Reach out to the counselling cell if stress is affecting your studies."
              ]
            }
          ],
          note: VERIFY,
          chips: ["Does the college have a library?", "What if I fail a subject?"]
        }
      },
      {
        id: "faq_student_services",
        category: "faq",
        keywords: [
          "student services:8", "student service:8", "id card:6", "identity card:6", "bonafide:6",
          "bonafide certificate:8", "scholarship:5", "grievance:5", "complaint:4", "bus pass:7", "no dues:6",
          "fee receipt:5", "student section:6", "student office:5", "certificate:2", "transcript:4", "concession:3",
          "railway concession:5", "library card:5", "student support:3", "services:2", "ragging:5",
          "counselling cell:6", "medical room:4"
        ],
        response: {
          label: "general",
          title: "Student services",
          intro: "Most colleges have a student section or office that handles everyday paperwork and support:",
          sections: [
            {
              items: [
                "ID card and library card issue or replacement.",
                "Bonafide certificate and other letters (for example for a bus pass, bank or scholarship).",
                "Scholarship and fee-concession information.",
                "No-dues certificate and fee receipts.",
                "Grievance redressal and anti-ragging support.",
                "Counselling and health support."
              ]
            }
          ],
          note: "Apply with a written request and your ID card. Processes differ by college. " + VERIFY,
          chips: ["How do I contact the college office?", "Where can I find scholarship information?"]
        }
      },
      {
        id: "faq_placement",
        category: "faq",
        keywords: [
          "placement:6", "internship:5", "job:4", "recruit:4", "recruiter:4", "recruitment:4", "campus drive:5",
          "campus interview:5", "career:3", "training and placement:7", "tp cell:6", "package:2", "salary:3",
          "resume:4", "mock interview:5", "aptitude:3"
        ],
        response: {
          label: "general",
          title: "Placements and internships",
          intro: "Many colleges have a Training and Placement (T&P) cell. It usually helps students with:",
          sections: [
            {
              items: [
                "Aptitude, coding and communication training.",
                "Resume reviews and mock interviews.",
                "Campus recruitment drives by visiting companies.",
                "Internship opportunities and industry talks."
              ]
            }
          ],
          note: "I don't have placement statistics or salary figures, and I won't invent any. Ask the T&P cell for official data.",
          chips: ["How do I contact the college office?", "How can I get academic support?"]
        }
      },
      {
        id: "faq_contact",
        category: "faq",
        keywords: [
          "contact:5", "phone:4", "telephone:4", "email:4", "e mail:4", "address:4", "location:4",
          "where is the college:6", "office hours:6", "timings:4", "working hours:5", "visit:3",
          "visit the campus:6", "reach:3", "helpline:5", "website:4", "principal:3", "how to reach:6", "campus visit:6"
        ],
        response: {
          label: "general",
          title: "Contacting the college",
          intro: "I don't hold your college's contact details, so I can't give a phone number or address. These are the reliable places to find them:",
          sections: [
            {
              items: [
                "The Contact page of the official college website.",
                "The admission helpdesk for admission queries.",
                "Your department office for academic queries.",
                "The general office during working hours."
              ]
            }
          ],
          note: "Beware of unofficial websites and phone numbers. Always use the official source.",
          chips: ["When are the admission dates?", "Where do I get a bonafide certificate?"]
        }
      },
      {
        id: "faq_general",
        category: "faq",
        keywords: ["faq:6", "frequently asked:6", "student faq:7", "common questions:6", "general questions:5", "student life:4"],
        response: {
          label: "general",
          title: "Student FAQs",
          intro: "These are the questions students ask most often. Pick one to continue:",
          sections: [
            {
              items: [
                "Attendance rules and what happens if it runs low.",
                "Assignments, journals and submissions.",
                "Academic support, mentoring and doubt sessions.",
                "Student services such as ID cards and certificates.",
                "Placements, internships and contacting the college."
              ]
            }
          ],
          note: VERIFY,
          chips: [
            "What is the attendance requirement?",
            "How do assignments work?",
            "How can I get academic support?",
            "Where do I get a bonafide certificate?"
          ]
        }
      },

      /* ====================== GENERAL / META ====================== */
      {
        id: "academic_info",
        category: "general",
        keywords: ["academic information:6", "academic info:6", "academics:4", "academic:2", "studies:2", "study:1"],
        response: {
          label: "general",
          title: "Academic information",
          intro: "Happy to help. Here are the academic topics I can cover:",
          sections: [
            {
              items: [
                "Examinations: internal assessments, semester exams and results.",
                "Departments and engineering branches.",
                "Attendance rules and assignments.",
                "Academic support, mentoring and the library."
              ]
            }
          ],
          note: VERIFY,
          chips: [
            "How do semester examinations work?",
            "What engineering departments are available?",
            "What is the attendance requirement?",
            "How can I get academic support?"
          ]
        }
      },
      {
        id: "college_info",
        category: "general",
        keywords: [
          "about the college:3", "about college:2", "about this college:5", "college information:5", "college info:5",
          "tell me about the college:6", "something about the college:6", "about your college:5", "college overview:5"
        ],
        response: {
          label: null,
          title: "About the college",
          intro: "I don't have verified details about a specific college, such as its history, accreditation or rankings, so I won't make any up. This chatbot is a general-purpose college assistant demo.",
          sections: [
            {
              heading: "What I can help with",
              items: [
                "Admission steps, eligibility and documents.",
                "Exam procedures, internal assessments and results.",
                "Typical engineering departments and branches.",
                "Events, workshops and student clubs.",
                "Campus facilities and everyday student FAQs."
              ]
            }
          ],
          note: "For official information about your college, visit its website or contact the college office.",
          chips: [
            "What engineering departments are available?",
            "Tell me about campus facilities",
            "How can I apply for admission?",
            "How do I contact the college office?"
          ]
        }
      },
      {
        id: "about_bot",
        category: "general",
        keywords: [
          "this chatbot:4", "chatbot:2", "chat bot:2", "who are you:4", "what are you:4", "about you:3",
          "your name:3", "who made you:3", "who created you:3", "introduce yourself:4", "are you a bot:3",
          "are you human:3", "are you real:3", "what is campusconnect:4", "campusconnect:3"
        ],
        response: {
          label: null,
          title: "About CampusConnect AI",
          intro: "I'm CampusConnect AI, a smart college assistant chatbot built for a college Assignment on Chatbot Development.",
          sections: [
            {
              heading: "What I do",
              items: [
                "Answer questions about admissions, examinations, departments, events, facilities and student FAQs.",
                "Understand your question by recognising keywords and intent, then reply with structured guidance.",
                "Suggest follow-up questions and remember the topic we are discussing."
              ]
            },
            {
              heading: "How I work",
              items: [
                "I'm rule-based and run entirely in your browser. No data is sent anywhere and no paid API is used."
              ]
            }
          ],
          note: "My answers are general guidance or labelled sample data, not official college records.",
          chips: ["What can you help me with?", "How can I apply for admission?"]
        }
      },
      {
        id: "help",
        kind: "menu",
        category: "general",
        keywords: [
          "help:2", "what can you do:5", "how can you help:5", "what do you do:4", "what can i ask:5", "menu:3",
          "options:2", "topics:3", "categories:3", "show topics:4", "what else:3", "features:2", "capabilities:3",
          "guide me:3", "what can you help me with:6"
        ],
        response: {
          label: null,
          title: "Here's what I can help with",
          intro: "Choose a topic or type your own question:",
          sections: [
            {
              items: [
                "Admission: procedure, eligibility, documents, fees.",
                "Examinations: internal assessments, semester exams, results.",
                "Departments: branches and how to choose one.",
                "Events: workshops, clubs and how to participate.",
                "Campus facilities: library, labs, canteen, sports.",
                "Student FAQs: attendance, assignments, academic support."
              ]
            }
          ],
          note: null,
          chips: [
            "How can I apply for admission?",
            "How do semester examinations work?",
            "What engineering departments are available?",
            "Tell me about college events",
            "Tell me about campus facilities",
            "Show me student FAQs"
          ]
        }
      },
      {
        id: "greeting",
        kind: "greeting",
        category: "general",
        maxTokens: 4,
        keywords: [
          "hello:2", "hi:2", "hey:2", "hii:2", "good morning:3", "good afternoon:3", "good evening:3",
          "greetings:3", "namaste:3", "howdy:2", "hola:2", "whats up:2"
        ],
        response: {
          label: null,
          title: "Hello!",
          intro: "Nice to meet you. I'm CampusConnect AI, your college assistant. What would you like to know?",
          sections: [],
          note: null,
          chips: [
            "How can I apply for admission?",
            "How do semester examinations work?",
            "What engineering departments are available?",
            "What can you help me with?"
          ]
        }
      },
      {
        id: "thanks",
        kind: "thanks",
        category: "general",
        maxTokens: 6,
        keywords: ["thank:4", "thank you:5", "thankyou:4", "thx:4", "appreciate:3", "helpful:2", "awesome:2", "great:1"],
        response: {
          label: null,
          title: "You're welcome!",
          intro: "Glad I could help.",
          sections: [],
          note: null,
          chips: ["What can you help me with?"]
        }
      },
      {
        id: "goodbye",
        kind: "goodbye",
        category: "general",
        maxTokens: 6,
        keywords: [
          "bye:5", "goodbye:5", "good bye:5", "see you:4", "see ya:4", "quit:3", "exit:3", "that is all:5",
          "thats all:5", "nothing else:5", "no thanks:5", "no thank you:5", "take care:4", "done:2"
        ],
        response: {
          label: null,
          title: "Goodbye!",
          intro: "Thanks for chatting with CampusConnect AI. Good luck with your studies. Start a new question any time.",
          sections: [],
          note: null,
          chips: ["What can you help me with?"]
        }
      }
    ]
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = KB;
  } else {
    root.CampusKnowledge = KB;
  }
})(typeof self !== "undefined" ? self : this);
