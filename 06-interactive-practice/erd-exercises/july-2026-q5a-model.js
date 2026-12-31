(() => {
    "use strict";

    const one = "Exactly one (||)";
    const optionalMany = "Zero or many (O<)";
    const mandatoryMany = "One or many (|<)";
    const slot = (id, type, expected, label, kindLabel) => ({ id, type, expected, label, kindLabel });
    const between = (fromSide, toSide, offsetY) => ({ fromSide, toSide, fromFraction: .5, toFraction: .5, offsetY });

    function connection(id, from, to, name, fromEnd, toEnd, route, rule) {
        return {
            from, to, route, rule, left: from, right: to,
            slots: [
                { ...slot(`${id}_FROM`, "card", fromEnd, `Endpoint beside ${from} on the ${from}–${to} line`), feedback: rule },
                slot(`${id}_NAME`, "rel", name, `Relationship name on the ${from}–${to} line`),
                { ...slot(`${id}_TO`, "card", toEnd, `Endpoint beside ${to} on the ${from}–${to} line`), feedback: rule },
            ],
        };
    }

    const tables = [
        { id: "STUDENT", layout: { x: 2, y: 20, w: 15.5 }, slots: [
            slot("E_STUDENT", "entity", "STUDENT", "Top-left entity"),
            slot("PK_STUDENT", "pk", "StudentID", "Student identifier"),
            slot("A_STUDENT_NAME", "attr", "Name", "Student name"),
            slot("A_STUDENT_PHONE", "attr", "PhoneNumber", "Student contact number"),
            slot("A_STUDENT_PROGRAM", "attr", "ProgramCode", "Student programme code"),
        ] },
        { id: "PARTICIPATION", kind: "bridge", layout: { x: 26, y: 20, w: 16 }, slots: [
            slot("E_PARTICIPATION", "entity", "PARTICIPATION", "Bridge between student and event"),
            slot("PK_PARTICIPATION", "pk", "ParticipationID", "Participation identifier"),
            slot("FK_PARTICIPATION_STUDENT", "fk", "StudentID", "Student reference in participation", "FK1"),
            slot("FK_PARTICIPATION_EVENT", "fk", "EventID", "Event reference in participation", "FK2"),
        ] },
        { id: "EVENT", layout: { x: 51, y: 20, w: 17.5 }, slots: [
            slot("E_EVENT", "entity", "EVENT", "Entity joined to both bridges"),
            slot("PK_EVENT", "pk", "EventID", "Event identifier"),
            slot("A_EVENT_NAME", "attr", "EventName", "Event name"),
            slot("A_EVENT_DATE", "attr", "EventDate", "Event date"),
            slot("A_EVENT_MERIT", "attr", "MeritPoints", "Points awarded for an event"),
            slot("FK_EVENT_STAFF", "fk", "StaffID", "Supervisor reference in event", "FK1"),
            slot("FK_EVENT_LEADER", "fk", "LeaderStudentID", "Student leader reference in event", "FK2"),
        ] },
        { id: "STAFF", layout: { x: 78, y: 20, w: 16.5 }, slots: [
            slot("E_STAFF", "entity", "STAFF", "Top-right entity"),
            slot("PK_STAFF", "pk", "StaffID", "Staff identifier"),
            slot("A_STAFF_NAME", "attr", "StaffName", "Staff name"),
        ] },
        { id: "EVENT_EQUIPMENT", kind: "bridge", layout: { x: 51, y: 74, w: 17.5 }, slots: [
            slot("E_EVENT_EQUIPMENT", "entity", "EVENT_EQUIPMENT", "Bridge between event and equipment"),
            slot("PKFK_USAGE_EVENT", "fk", "EventID", "Event reference and part of the bridge primary key", "PK/FK1"),
            slot("PKFK_USAGE_EQUIPMENT", "fk", "EquipmentID", "Equipment reference and part of the bridge primary key", "PK/FK2"),
            slot("A_USAGE_QUANTITY", "attr", "QuantityUsed", "Quantity used for an event"),
        ] },
        { id: "EQUIPMENT", layout: { x: 78, y: 74, w: 16.5 }, slots: [
            slot("E_EQUIPMENT", "entity", "EQUIPMENT", "Bottom-right entity"),
            slot("PK_EQUIPMENT", "pk", "EquipmentID", "Equipment identifier"),
            slot("A_EQUIPMENT_NAME", "attr", "EquipmentName", "Equipment name"),
            slot("A_EQUIPMENT_STOCK", "attr", "TotalQuantity", "Total quantity in store"),
        ] },
    ];
    const relationships = [
        connection("STUDENT_PARTICIPATION", "STUDENT", "PARTICIPATION", "records", one, optionalMany,
            between("right", "left", 88), "A student may have zero or many participation records. Each participation record is for exactly one student."),
        connection("PARTICIPATION_EVENT", "PARTICIPATION", "EVENT", "belongs to", mandatoryMany, one,
            between("right", "left", 88), "An event must have one or more participation records. Each participation record belongs to exactly one event."),
        connection("STAFF_EVENT", "STAFF", "EVENT", "supervises", one, optionalMany,
            between("left", "right", 88), "Every event has one staff supervisor. A staff member may supervise zero or many events."),
        connection("STUDENT_EVENT", "STUDENT", "EVENT", "leads", one, optionalMany,
            { ...between("top", "top"), viaY: 72 }, "Every event has exactly one student leader. A student may lead zero or many events."),
        connection("EVENT_USAGE", "EVENT", "EVENT_EQUIPMENT", "requires", one, optionalMany,
            between("bottom", "top"), "An event may have zero or many equipment usage rows. Each usage row refers to one event."),
        connection("USAGE_EQUIPMENT", "EVENT_EQUIPMENT", "EQUIPMENT", "uses", optionalMany, one,
            between("right", "left", 88), "An equipment type may appear in zero or many usage rows. Each usage row refers to one equipment type."),
    ];

    const fields = tables.flatMap((table) => table.slots);
    const choices = (type) => [...new Set(fields.filter((item) => item.type === type).map((item) => item.expected))].sort();
    window.CROW_EXERCISE = {
        id: "july-2026-q5a",
        version: "v1",
        stageHeight: 820,
        minimumScale: .14,
        syncOnReturn: true,
        successMessage: "Both many-to-many relationships are resolved. Staff supervision and student leadership are separate relationships, and each endpoint matches the question.",
        tables, relationships,
        bank: {
            entity: choices("entity"),
            pk: choices("pk"),
            fk: choices("fk"),
            attr: choices("attr"),
            rel: relationships.map(({ slots }) => slots[1].expected).sort(),
            card: [one, "Zero or one (O|)", mandatoryMany, optionalMany],
        },
    };
})();
