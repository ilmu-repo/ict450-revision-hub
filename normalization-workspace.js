(() => {
  "use strict";

  const stages = ["UNF", "1NF", "2NF", "3NF"];
  const figureFields = ["Assessment Details", "Due Date", "Marks", "Course Details", "Lecturer Name", "Office Location"];
  const figureRows = [
    ["Q1 - Quiz 1", "11/3/2026", "35", "CSC402 - Programming 1", "Dr. Hafidzah", "20, Level 1"],
    ["Q1 - Quiz 1", "13/3/2026", "30", "ICT450 - Database Design", "Miss Intan", "36, Level 2"],
    ["LQ - Lab Quiz", "20/3/2026", "51", "ICT450 - Database Design", "Miss Intan", ""],
    ["CS - Case Study", "15/4/2026", "88", "MAT116 - Fundamental Mathematics", "Encik Haikal", "33, Level 2"],
    ["ASG1 - Assignment 1", "11/3/2026", "50", "CSC402 - Programming 1", "Dr. Hafidzah", ""],
  ];
  const rawFields = ["AssessmentDetails", "DueDate", "Marks", "CourseDetails", "LecturerName", "OfficeLocation"];
  const atomicFields = ["AssessmentCode", "AssessmentType", "DueDate", "Marks", "CourseCode", "CourseName", "LecturerName", "OfficeLocation"];
  const identifiers = ["CourseCode", "AssessmentCode"];
  const normalize = (text) => text.toLowerCase().replace(/[\s_-]/g, "");

  const atomicRows = figureRows.map(([assessment, due, marks, course, lecturer, office]) =>
    [...assessment.split(" - "), due, marks, ...course.split(" - "), lecturer, office]);
  const lecturerNames = [...new Set(atomicRows.map((row) => row[6]))];
  const offices = new Map(atomicRows.filter((row) => row[7]).map((row) => [row[6], row[7]]));
  const resolvedRows = atomicRows.map((row) =>
    [...row.slice(0,7), row[7] || offices.get(row[6]), `L${lecturerNames.indexOf(row[6]) + 1}`]);

  const employeeFields = ["StaffID", "StaffName", "Position", "DepartmentID", "DepartmentName", "SkillID", "SkillName", "CompletionDate"];
  const employeeRows = [
    ["1.", "304", "Intan Syafinaz", "Analyst", "D1 - Data Analytic", "AD - Advanced Database", "1/1/2025"],
    ["2.", "304", "Intan Syafinaz", "Analyst", "D1 - Data Analytic", "BM - Basic DB Manipulation", "3/1/2025"],
    ["3.", "301", "Robert James", "UI/UX Designer", "D2 - Software development", "AD - Advanced Database", "1/1/2025"],
    ["4.", "302", "Mohd Fikri Mohd Ali", "Developer", "D2 - Software development", "-", "-"],
    ["5.", "307", "Zinnirah", "Developer", "D2 - Software development", "AD - Advanced Database", "1/1/2025"],
    ["6.", "307", "Zinnirah", "Developer", "D2 - Software development", "FF - Frontend Frameworks", "Not complete yet"],
    ["7.", "305", "Linda Clark", "System Admin", "D3 - Network and Systems Administration", "BM - Basic DB Manipulation", "3/1/2025"],
  ];
  const employeeFacts = employeeRows.map(([, staff, name, position, department, skill, date]) => [
    staff, name, position, ...department.split(" - "), ...(skill === "-" ? [null,null] : skill.split(" - ")),
    date === "-" || date === "Not complete yet" ? null : date,
  ]);

  const cases = {
    "JULY26-Q3-C":{
      route:"#normalization", title:"Sarah’s performance record", stages,
      figureLabel:"Figure 1", figureCaption:"Sarah’s Performance Record", figureFields, figureRows,
      image:"03-study-guides/july-2026-q3-figure-1.png", width:1184, height:752,
      figureNote:"The blank cells are shown as they appear in the question.",
      businessRule:"Each course is assigned to one lecturer. A lecturer can teach several courses.",
      prompts:{
        UNF:"Copy the six attribute headings in Figure 1 into one structure. Keep the combined details as shown. Mark the key in 1NF.",
        "1NF":"Split the combined course and assessment details. Which two codes identify one result?",
        "2NF":"Remove partial dependencies. Which fields depend on one code? Which fields need both codes?",
        "3NF":"Remove transitive dependencies. What determines the office location? Mark each primary and foreign key.",
      },
      rawFields, atomicFields, identifiers, supportsUniqueNames:true,
      aliases:{
        courseid:"CourseCode", assessmentid:"AssessmentCode", assessmentdescription:"AssessmentType",
        coursetitle:"CourseName", lecturer:"LecturerName", office:"OfficeLocation", officeaddress:"OfficeLocation",
        score:"Marks", deadline:"DueDate", lecturerkey:"LecturerID",
      },
      additionalFields:["LecturerID"],
      flatExtra:{
        UNF:"Keep AssessmentDetails and CourseDetails together as they appear in Figure 1.",
        "1NF":"Split AssessmentDetails and CourseDetails into their atomic code and description fields.",
      },
      flatKeyHint:"Q1 appears in two courses.",
      families:sarahFamilies,
      source(stage) {
        if (stage === "UNF") return {fields:rawFields, rows:figureRows};
        if (stage === "1NF") return {fields:atomicFields, rows:atomicRows};
        return {fields:atomicFields, rows:resolvedRows, additionalFields:["LecturerID"]};
      },
      feedback(stage, rows) {
        return {
          summary:`Recovered all ${rows.length === 5 ? "five" : rows.length} records. The two Q1 results are separate.`,
          note:stage === "2NF" || stage === "3NF"
            ? "For this check, a blank office is treated as an omitted repeat of the lecturer’s stated office. Figure 1 still shows both blanks."
            : "",
        };
      },
    },
    "JULY25-Q3-C":{
      route:"#normalization/july-2025", title:"Employee skills record", stages:["1NF","2NF","3NF"],
      figureLabel:"Table 3", figureCaption:"Employee Skills Records of IT Creative Solution in 2025",
      figureFields:["Item","Staff ID","Staff Name","Position","Department ID & Name","Skill ID & Skill Name","Completion Date"],
      figureRows:employeeRows, image:"03-study-guides/july-2025-q3-table-3.png", width:1331, height:759,
      figureNote:"The printed dashes and “Not complete yet” are kept as shown. Item is the printed row number.",
      businessRule:"Each employee can list up to two skills. An employee may have no listed skill. Use Table 3 for Question 3(c).",
      prompts:{
        "1NF":"Split the combined department and skill fields. Identify one staff–skill record with a composite key. Use a nullable date for a listed skill that is incomplete.",
        "2NF":"Remove partial dependencies. A staff member must be recordable without a skill, and a skill can exist without an employee.",
        "3NF":"Remove transitive dependencies. Check that staff details can still be stored when there is no matching staff–skill record.",
      },
      atomicFields:employeeFields, identifiers:["StaffID","SkillID"],
      aliases:{employeeid:"StaffID", employeename:"StaffName", deptid:"DepartmentID", deptname:"DepartmentName",
        skillcode:"SkillID", skilldescription:"SkillName", jobtitle:"Position", certificationdate:"CompletionDate"},
      flatExtra:{"1NF":"Use one atomic attribute for each part of the department and skill details."},
      flatKeyHint:"StaffID repeats for employees with two skills, and SkillID repeats across different employees.",
      families:employeeFamilies,
      optionalKey:"SkillID",
      source(stage) {
        const rows = stage === "1NF" ? employeeFacts.filter((row) => row[5] !== null) : employeeFacts;
        return {fields:employeeFields, rows};
      },
      feedback(stage, rows) {
        if (stage === "1NF") return {
          summary:`Checked ${rows.length} listed staff–skill records against Table 3.`,
          note:"Staff 302 has no SkillID to put in the composite key. Keep this staff record for the decomposition. Staff 307’s FF skill is listed, with a NULL completion date.",
        };
        const staffCount = new Set(rows.map((row) => row[0])).size;
        const skillCount = rows.filter((row) => row[5] !== null).length;
        return {
          summary:`Recovered all ${rows.length} source rows, with ${staffCount} staff and ${skillCount} listed staff–skill records.`,
          note:"Staff 302 is retained without a staff–skill row. Staff 307 has an FF row with a NULL completion date because the skill is listed and still incomplete.",
        };
      },
    },
  };
  for (const exercise of Object.values(cases)) {
    exercise.fieldLookup = new Map([
      ...[...(exercise.rawFields || []), ...exercise.atomicFields, ...(exercise.additionalFields || [])].map((field) => [normalize(field), field]),
      ...Object.entries(exercise.aliases),
    ]);
  }

  function parseSchema(draft, exercise) {
    const relations = [];
    const problems = [];
    const names = new Set();
    for (const [index, line] of draft.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      const match = /^\s*([a-z][\w ]*)\s*\(([^()]*)\)\s*;?\s*$/i.exec(line);
      if (!match) {
        problems.push(`Line ${index + 1}. Write a relation as NAME(Field, Field).`);
        continue;
      }
      const name = match[1].trim();
      if (names.has(normalize(name))) problems.push(`Use a different name for each relation. ${name} appears more than once.`);
      names.add(normalize(name));
      const fields = [];
      const foreignKeyNumbers = new Set();
      for (const token of match[2].split(",")) {
        const field = /^(?:(PK(?:\s*\/\s*FK\d*)?|FK\d*)\s+)?([a-z][\w -]*)$/i.exec(token.trim());
        const id = field && exercise.fieldLookup.get(normalize(field[2]));
        if (!id) {
          problems.push(`${name}: check the attribute “${token.trim() || "(empty)"}”. Use a field from ${exercise.figureLabel} or one of its atomic parts.`);
          continue;
        }
        if (fields.some((entry) => entry.id === id)) problems.push(`${name}: list ${id} once.`);
        const marker = field[1]?.toUpperCase() || "";
        const number = /FK(\d+)$/.exec(marker)?.[1];
        if (number) {
          if (foreignKeyNumbers.has(number)) problems.push(`${name}: give each foreign key a different number. FK${number} is repeated.`);
          foreignKeyNumbers.add(number);
        }
        fields.push({id, pk:marker.startsWith("PK"), fk:marker.includes("FK")});
      }
      relations.push({name, fields, key:fields.filter((field) => field.pk).map((field) => field.id)});
    }
    if (!relations.length && !problems.length) problems.push("Write at least one relation to check this stage.");
    return {relations, problems};
  }

  const signature = (fields) => [...fields].sort().join("+");
  const difference = (left, right) => left.filter((field) => !right.includes(field));

  function checkFlat(stage, relations, problems, exercise) {
    if (relations.length !== 1) {
      problems.push(`Show one ${stage} structure before decomposing the relation.`);
      return;
    }
    const [relation] = relations;
    const fields = relation.fields.map((field) => field.id);
    const expected = stage === "UNF" ? exercise.rawFields : exercise.atomicFields;
    const missing = difference(expected, fields);
    const extra = difference(fields, expected);
    if (missing.length) problems.push(`Include ${missing.join(", ")} in the ${stage} structure.`);
    if (extra.length) problems.push(`Check these fields: ${extra.join(", ")}. ${exercise.flatExtra[stage]}`);
    if (stage === "UNF" && relation.fields.some(({pk,fk}) => pk || fk)) {
      problems.push("Figure 1 does not declare keys. Show the original structure here and mark the key in 1NF.");
    }
    if (stage === "1NF" && signature(relation.key) !== signature(exercise.identifiers)) {
      problems.push(`Mark ${exercise.identifiers.join(" and ")} as the composite PK. ${exercise.flatKeyHint}`);
    }
    if (stage === "1NF" && relation.fields.some(({fk}) => fk)) {
      problems.push("Foreign keys link to other relations after decomposition. Leave them out of this single 1NF relation.");
    }
  }

  function sarahFamilies(stage, relations, uniqueNames, problems) {
    const third = stage === "3NF";
    const usesId = relations.some(({fields}) => fields.some(({id}) => id === "LecturerID"));
    const lecturerKey = usesId ? "LecturerID" : "LecturerName";
    const families = [
      {key:["CourseCode"], payload:third ? ["CourseName", lecturerKey] : ["CourseName","LecturerName","OfficeLocation"], foreign:third ? [lecturerKey] : []},
      {key:["AssessmentCode"], payload:["AssessmentType"]},
      {key:identifiers, payload:["DueDate","Marks"]},
    ];
    if (third) {
      families.push({key:[lecturerKey], payload:usesId ? ["LecturerName","OfficeLocation"] : ["OfficeLocation"]});
      if (!usesId && !uniqueNames) problems.push("If LecturerName identifies each lecturer, select the unique-name assumption. You can also introduce a LecturerID.");
    }
    return families;
  }

  function employeeFamilies(stage) {
    const third = stage === "3NF";
    const families = [
      {key:["StaffID"], payload:third ? ["StaffName","Position","DepartmentID"] : ["StaffName","Position","DepartmentID","DepartmentName"],
        foreign:third ? ["DepartmentID"] : [], standalone:"Keep a staff relation keyed by StaffID so staff 302 can be stored without a skill."},
      {key:["SkillID"], payload:["SkillName"]},
      {key:["StaffID","SkillID"], payload:["CompletionDate"]},
    ];
    if (third) families.push({key:["DepartmentID"],payload:["DepartmentName"]});
    return families;
  }

  function checkDecomposition(stage, relations, uniqueNames, problems, exercise) {
    const families = exercise.families(stage,relations,uniqueNames,problems);
    const byKey = new Map(families.map((family) => [signature(family.key), {...family, members:[]}]));
    for (const relation of relations) {
      const family = byKey.get(signature(relation.key));
      if (!family) {
        problems.push(`${relation.name}: mark a primary key that determines this relation’s attributes.`);
        continue;
      }
      family.members.push(relation);
      for (const {id, pk, fk} of relation.fields) {
        if (!pk && !family.payload.includes(id)) {
          problems.push(`${relation.name}: ${id} does not belong under this key in ${stage}. Check which field determines it.`);
        }
        const required = (family.key.length === 2 && pk) || family.foreign?.includes(id);
        if (required && !fk) problems.push(`${relation.name}: mark ${id} as a foreign key as well.`);
        if (fk && !required && !pk) problems.push(`${relation.name}: ${id} is a descriptive field here. Remove its FK marker.`);
      }
    }
    for (const {key, payload, members, standalone} of byKey.values()) {
      if (standalone && !members.length) problems.push(standalone);
      const present = members.flatMap(({fields}) => fields.filter(({pk}) => !pk).map(({id}) => id));
      const missing = difference(payload,present);
      if (missing.length) problems.push(`Include ${missing.join(", ")} under ${key.join(" + ")}.`);
      for (const id of new Set(present)) {
        if (present.filter((field) => field === id).length > 1) problems.push(`Store ${id} once under ${key.join(" + ")}.`);
      }
      if (key.length === 1 && members.filter(({fields}) => fields.some(({pk,fk}) => pk && !fk)).length !== 1) {
        if (members.length) problems.push(`Keep one parent relation with PK ${key[0]}. If you split its descriptive fields, use PK/FK in the additional relations.`);
      }
    }
  }

  function join(left, right, keepLeft = false) {
    if (!right.length) return keepLeft ? left : [];
    const fields = Object.keys(right[0]);
    return left.flatMap((prior) => {
      const matches = right.filter((row) => fields.every((field) => !(field in prior) || row[field] === prior[field]));
      return matches.length ? matches.map((row) => ({...prior,...row})) : keepLeft ? [prior] : [];
    });
  }

  function reconstruct(stage, relations, problems, exercise) {
    const {fields, rows:input, additionalFields = []} = exercise.source(stage);
    const source = input.map((row) => Object.fromEntries([...fields, ...additionalFields].map((field,i) => [field,row[i]])));
    const optionalKey = stage === "2NF" || stage === "3NF" ? exercise.optionalKey : undefined;
    const parentTables = [];
    const optionalTables = [];
    for (const relation of relations) {
      const optional = optionalKey && relation.key.includes(optionalKey);
      const rows = new Map();
      for (const original of source) {
        if (optional && original[optionalKey] === null) continue;
        const row = Object.fromEntries(relation.fields.map(({id}) => [id,original[id]]));
        const id = JSON.stringify(relation.key.length ? relation.key.map((key) => row[key]) : row);
        if (rows.has(id) && JSON.stringify(rows.get(id)) !== JSON.stringify(row)) {
          problems.push(`${relation.name}: the chosen key identifies different values in the source rows.`);
          return [];
        }
        rows.set(id,row);
      }
      (optional ? optionalTables : parentTables).push([...rows.values()]);
    }
    const parents = parentTables.reduce((rows,table) => join(rows,table),[{}]);
    const joined = optionalKey ? join(parents,optionalTables.reduce((rows,table) => join(rows,table),[{}]),true) : parents;
    const values = (row) => fields.map((field) => row[field] ?? null);
    const pack = (rows) => rows.map((row) => JSON.stringify(values(row))).sort().join("\n");
    if (pack(joined) !== pack(source)) {
      problems.push("Joining the relations does not recover the source records exactly once.");
      return [];
    }
    const reconstructed = new Map(joined.map((row) => {
      const record = values(row);
      return [JSON.stringify(record), record];
    }));
    return source.map((row) => reconstructed.get(JSON.stringify(values(row))));
  }

  function check(stage, draft, uniqueNames, caseId = "JULY26-Q3-C") {
    const exercise = cases[caseId];
    const {relations, problems} = parseSchema(draft,exercise);
    if (!problems.length) {
      if (stage === "UNF" || stage === "1NF") checkFlat(stage,relations,problems,exercise);
      else checkDecomposition(stage,relations,uniqueNames,problems,exercise);
    }
    const rows = problems.length ? [] : reconstruct(stage,relations,problems,exercise);
    return {problems, rows, fields:stage === "UNF" ? exercise.figureFields : exercise.atomicFields,
      ...(problems.length ? {} : exercise.feedback(stage,rows))};
  }

  window.ICT450_NORMALIZATION = {cases, check};
})();
