// Offline suggestion lists for the job posting form.

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
  // Union territories
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const CITIES = [
  ["Chennai", "Tamil Nadu"], ["Coimbatore", "Tamil Nadu"], ["Madurai", "Tamil Nadu"],
  ["Tiruchirappalli", "Tamil Nadu"], ["Salem", "Tamil Nadu"], ["Tirunelveli", "Tamil Nadu"],
  ["Vellore", "Tamil Nadu"], ["Erode", "Tamil Nadu"], ["Tiruppur", "Tamil Nadu"], ["Hosur", "Tamil Nadu"],
  ["Bengaluru", "Karnataka"], ["Mysuru", "Karnataka"], ["Mangaluru", "Karnataka"], ["Hubballi", "Karnataka"],
  ["Hyderabad", "Telangana"], ["Warangal", "Telangana"],
  ["Visakhapatnam", "Andhra Pradesh"], ["Vijayawada", "Andhra Pradesh"], ["Tirupati", "Andhra Pradesh"],
  ["Kochi", "Kerala"], ["Thiruvananthapuram", "Kerala"], ["Kozhikode", "Kerala"], ["Thrissur", "Kerala"],
  ["Mumbai", "Maharashtra"], ["Pune", "Maharashtra"], ["Nagpur", "Maharashtra"], ["Nashik", "Maharashtra"],
  ["Thane", "Maharashtra"], ["Navi Mumbai", "Maharashtra"], ["Aurangabad", "Maharashtra"],
  ["Ahmedabad", "Gujarat"], ["Surat", "Gujarat"], ["Vadodara", "Gujarat"], ["Rajkot", "Gujarat"], ["Gandhinagar", "Gujarat"],
  ["New Delhi", "Delhi"], ["Gurugram", "Haryana"], ["Faridabad", "Haryana"],
  ["Noida", "Uttar Pradesh"], ["Greater Noida", "Uttar Pradesh"], ["Lucknow", "Uttar Pradesh"],
  ["Kanpur", "Uttar Pradesh"], ["Ghaziabad", "Uttar Pradesh"], ["Varanasi", "Uttar Pradesh"],
  ["Jaipur", "Rajasthan"], ["Udaipur", "Rajasthan"], ["Jodhpur", "Rajasthan"],
  ["Kolkata", "West Bengal"], ["Durgapur", "West Bengal"],
  ["Bhubaneswar", "Odisha"], ["Patna", "Bihar"], ["Ranchi", "Jharkhand"], ["Jamshedpur", "Jharkhand"],
  ["Indore", "Madhya Pradesh"], ["Bhopal", "Madhya Pradesh"], ["Raipur", "Chhattisgarh"],
  ["Chandigarh", "Chandigarh"], ["Mohali", "Punjab"], ["Ludhiana", "Punjab"], ["Amritsar", "Punjab"],
  ["Dehradun", "Uttarakhand"], ["Shimla", "Himachal Pradesh"], ["Guwahati", "Assam"],
  ["Panaji", "Goa"], ["Puducherry", "Puducherry"], ["Srinagar", "Jammu and Kashmir"],
];

export const LOCATION_SUGGESTIONS = [
  ...STATES.map((state) => `${state}, India`),
  ...CITIES.filter(([city, state]) => city !== state).map(([city, state]) => `${city}, ${state}, India`),
  "Remote, India",
  "Remote",
  "Hybrid, India",
  "Multiple locations, India",
];

export const JOB_TITLE_SUGGESTIONS = [
  // Engineering
  "Software Engineer", "Senior Software Engineer", "Junior Software Engineer", "Software Developer",
  "Frontend Developer", "Senior Frontend Developer", "Backend Developer", "Senior Backend Developer",
  "Full Stack Developer", "Senior Full Stack Developer", "React Developer", "Angular Developer",
  "Node.js Developer", "Java Developer", "Python Developer", "PHP Developer", ".NET Developer",
  "Android Developer", "iOS Developer", "Flutter Developer", "React Native Developer", "Mobile App Developer",
  "DevOps Engineer", "Cloud Engineer", "Site Reliability Engineer", "Data Engineer", "Data Scientist",
  "Data Analyst", "Machine Learning Engineer", "AI Engineer", "QA Engineer", "Test Engineer",
  "Automation Test Engineer", "Embedded Engineer", "Network Engineer", "System Administrator",
  "Cybersecurity Analyst", "Database Administrator", "Technical Lead", "Engineering Manager",
  "Solutions Architect", "Software Architect", "Technical Support Engineer", "IT Support Executive",
  "Web Developer", "WordPress Developer", "Game Developer", "Blockchain Developer", "Salesforce Developer",
  "SAP Consultant",
  // Design and product
  "UI/UX Designer", "Senior Product Designer", "Product Designer", "Graphic Designer", "Visual Designer",
  "Motion Graphics Designer", "Video Editor", "Product Manager", "Senior Product Manager",
  "Associate Product Manager", "Project Manager", "Program Manager", "Scrum Master", "Business Analyst",
  // Sales and marketing
  "Sales Executive", "Business Development Executive", "Business Development Manager", "Inside Sales Executive",
  "Sales Manager", "Area Sales Manager", "Key Account Manager", "Account Executive", "Pre-Sales Consultant",
  "Digital Marketing Executive", "Digital Marketing Manager", "SEO Specialist", "Social Media Manager",
  "Content Writer", "Copywriter", "Performance Marketing Manager", "Marketing Manager", "Brand Manager",
  "Customer Success Manager", "Customer Support Executive", "Telecaller", "Relationship Manager",
  // People, finance and operations
  "HR Executive", "HR Manager", "HR Generalist", "Talent Acquisition Specialist", "Recruiter",
  "Technical Recruiter", "Accountant", "Senior Accountant", "Accounts Executive", "Finance Manager",
  "Financial Analyst", "Chartered Accountant", "Payroll Executive", "Operations Executive",
  "Operations Manager", "Office Administrator", "Front Office Executive", "Executive Assistant",
  "Supply Chain Executive", "Logistics Coordinator", "Purchase Executive", "Store Manager",
  "Legal Associate", "Company Secretary",
  // Other common roles
  "Mechanical Engineer", "Civil Engineer", "Electrical Engineer", "Site Engineer", "Production Engineer",
  "Quality Engineer", "Maintenance Engineer", "Teacher", "Trainer", "Nurse", "Pharmacist",
  "Medical Representative", "Delivery Executive", "Driver", "Intern", "Software Engineering Intern",
  "Marketing Intern", "Graduate Trainee",
];

export const DEPARTMENT_SUGGESTIONS = [
  "Engineering", "Software Development", "Product", "Product & Design", "Design", "UI/UX Design",
  "Data & Analytics", "Data Science", "Artificial Intelligence", "Quality Assurance", "DevOps",
  "IT", "IT Support", "Information Security", "Cloud & Infrastructure", "Research & Development",
  "Sales", "Business Development", "Inside Sales", "Pre-Sales", "Marketing", "Digital Marketing",
  "Content", "Brand & Communications", "Public Relations", "Customer Success", "Customer Support",
  "Human Resources", "Talent Acquisition", "Learning & Development", "Finance", "Accounts",
  "Finance & Accounts", "Legal", "Compliance", "Administration", "Operations", "Supply Chain",
  "Logistics", "Procurement", "Manufacturing", "Production", "Quality Control", "Maintenance",
  "Projects", "Consulting", "Healthcare", "Education & Training", "Hospitality", "Retail",
  "Management", "Strategy",
];
