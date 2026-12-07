import { describe, expect, it } from "vitest";

import {
  createEmptyMember,
  findMatchingCustomer,
  getBookingDocsProgress,
  getPassportExpiryStatus,
  memberHasDocument,
  mergeCustomerMembers,
  upsertMemberDocument,
} from "@/lib/customer-documents";
import type { Booking, Customer, Lead, TravellerMember } from "@/lib/travel-data";
import { upsertCustomerFromLead } from "@/lib/travel-pipeline";

describe("customer traveller vault and reusable documents", () => {
  it("matches existing customers by phone, email, or id without matching empty strings", () => {
    const customers: Customer[] = [
      {
        id: "CU-101",
        name: "Aarav Mehta",
        initials: "AM",
        email: "",
        phone: "+91 98765 12040",
        trips: 1,
        spent: 100000,
        nextTrip: "Dubai · 12 Dec",
      },
      {
        id: "CU-102",
        name: "Diya Kapoor",
        initials: "DK",
        email: "diya@example.com",
        phone: "+91 98204 33418",
        trips: 1,
        spent: 150000,
        nextTrip: "Kyoto · 18 Dec",
      },
    ];

    expect(findMatchingCustomer(customers, { email: "", phone: "9820433418" })?.id).toBe("CU-102");
    expect(findMatchingCustomer(customers, { email: "", name: "Someone New" })).toBeUndefined();
    expect(findMatchingCustomer(customers, { phone: "+919876512040" })?.id).toBe("CU-101");
  });

  it("stores multiple members with specific documents once and reuses them on future trips", () => {
    const firstLead: Lead = {
      id: "LD-501",
      name: "Karthik Subramanian",
      email: "karthik@example.com",
      phone: "+91 98400 11223",
      destination: "Dubai",
      budget: 180000,
      travellers: 2,
      source: "Walk-in",
      status: "Won",
      notes: "",
      createdAt: "01 Dec 2026",
      followUp: "—",
    };
    const firstBooking: Booking = {
      id: "SH-501",
      customer: "Karthik Subramanian",
      initials: "KS",
      destination: "Dubai",
      travelDate: "14 Mar 2027",
      travellers: 2,
      amount: 180000,
      paid: 50000,
      status: "Partially paid",
      requiredDocs: ["Passport", "Aadhar"],
    };

    const initialMembers: TravellerMember[] = [
      upsertMemberDocument(
        {
          id: "MEM-1",
          name: "Karthik Subramanian",
          relation: "Self",
          passportNumber: "P1122334",
          passportExpiry: "2032-05-10",
          documents: [],
        },
        {
          type: "Aadhar",
          number: "4455 6677 8899",
          fileName: "karthik-aadhar.pdf",
          fileUrl: "/api/documents/file/karthik-aadhar.pdf",
          uploadedAt: "01 Dec 2026",
        },
      ),
      {
        id: "MEM-2",
        name: "Divya Karthik",
        relation: "Spouse",
        passportNumber: "P1122335",
        passportExpiry: "2032-05-10",
        aadharNumber: "9988 7766 5544",
        documents: [],
      },
    ];

    const firstResult = upsertCustomerFromLead([], firstLead, firstBooking, {
      city: "Chennai",
      members: initialMembers,
    });

    expect(firstResult.customers).toHaveLength(1);
    const savedCustomer = firstResult.customers[0]!;
    expect(savedCustomer.city).toBe("Chennai");
    expect(savedCustomer.members).toHaveLength(2);
    expect(memberHasDocument(savedCustomer.members![0]!, "Passport")).toBe(true);
    expect(memberHasDocument(savedCustomer.members![0]!, "Aadhar")).toBe(true);
    expect(savedCustomer.members![0]!.aadharNumber).toBe("4455 6677 8899");

    // Future trip: same customer books again with a 3rd member (child) added
    const secondLead: Lead = {
      ...firstLead,
      id: "LD-502",
      customerId: savedCustomer.id,
      destination: "Singapore",
      travellers: 3,
      budget: 240000,
    };
    const secondBooking: Booking = {
      id: "SH-502",
      customer: "Karthik Subramanian",
      initials: "KS",
      destination: "Singapore",
      travelDate: "10 Jun 2027",
      travellers: 3,
      amount: 240000,
      paid: 0,
      status: "Awaiting payment",
      customerId: savedCustomer.id,
    };

    const childMember: TravellerMember = {
      id: "MEM-3",
      name: "Aadhav Karthik",
      relation: "Child",
      passportNumber: "P9988771",
      documents: [],
    };

    const secondResult = upsertCustomerFromLead(
      firstResult.customers,
      secondLead,
      secondBooking,
      { members: [...(savedCustomer.members ?? []), childMember] },
    );

    expect(secondResult.customerId).toBe(savedCustomer.id);
    const updatedCustomer = secondResult.customers[0]!;
    expect(updatedCustomer.trips).toBe(2);
    expect(updatedCustomer.members).toHaveLength(3);
    // Original members' documents remain intact and reusable
    expect(updatedCustomer.members![0]!.documents[0]?.fileName).toBe("karthik-aadhar.pdf");
    expect(updatedCustomer.members![2]!.name).toBe("Aadhav Karthik");
  });

  it("tracks per-member required document readiness on a booking", () => {
    const members: TravellerMember[] = [
      {
        id: "M1",
        name: "Aarav",
        relation: "Self",
        passportNumber: "Z111",
        aadharNumber: "1111 2222 3333",
        documents: [
          {
            id: "D1",
            type: "Photo",
            fileName: "aarav.jpg",
            fileUrl: "data:image/png;base64,abc",
            uploadedAt: "01 Dec 2026",
          },
        ],
      },
      {
        id: "M2",
        name: "Riya",
        relation: "Spouse",
        passportNumber: "Z222",
        documents: [],
      },
    ];

    const partial = getBookingDocsProgress(
      {
        travellers: 2,
        memberIds: ["M1", "M2"],
        requiredDocs: ["Passport", "Aadhar", "Photo"],
      },
      { members },
    );

    expect(partial.readyMembers).toBe(1);
    expect(partial.completedSlots).toBe(4); // M1 has 3, M2 has 1
    expect(partial.totalSlots).toBe(6);
    expect(partial.isComplete).toBe(false);

    const updatedMembers = mergeCustomerMembers(members, [
      {
        ...members[1]!,
        aadharNumber: "4444 5555 6666",
        documents: [
          {
            id: "D2",
            type: "Photo",
            fileName: "riya.jpg",
            fileUrl: "data:image/png;base64,def",
            uploadedAt: "01 Dec 2026",
          },
        ],
      },
    ]);

    const ready = getBookingDocsProgress(
      {
        travellers: 2,
        memberIds: ["M1", "M2"],
        requiredDocs: ["Passport", "Aadhar", "Photo"],
      },
      { members: updatedMembers },
    );
    expect(ready.readyMembers).toBe(2);
    expect(ready.isComplete).toBe(true);
  });

  it("flags expired and soon-to-expire passports", () => {
    const ref = new Date("2026-12-01T12:00:00");
    expect(getPassportExpiryStatus("2026-10-01", ref)).toBe("expired");
    expect(getPassportExpiryStatus("2027-03-01", ref)).toBe("expiring_soon");
    expect(getPassportExpiryStatus("2030-05-01", ref)).toBeNull();
  });

  it("supports Adult and Child passengerType on members", () => {
    const adult = createEmptyMember([], { name: "Rohan", relation: "Self" });
    expect(adult.passengerType).toBe("Adult");

    const childByRelation = createEmptyMember([adult.id], { name: "Aryan", relation: "Child" });
    expect(childByRelation.passengerType).toBe("Child");

    const explicitChild = createEmptyMember([adult.id], {
      name: "Meera",
      relation: "Family",
      passengerType: "Child",
    });
    const merged = mergeCustomerMembers([explicitChild], [{ ...explicitChild, phone: "9999999999" }]);
    expect(merged[0]?.passengerType).toBe("Child");
  });
});
