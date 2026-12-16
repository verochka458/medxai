export function makeSeed() {
  const today = new Date();
  const date = (n) => {
    const d = new Date(today);
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  return {
    projects: [
      {
        id: "p1",
        name: "Segmentation backbone",
        description:
          "Plan a U-Net baseline, preprocessing and model integration.",
        color: "#7161ef",
      },
      {
        id: "p2",
        name: "Explainability study",
        description:
          "Define scalar targets, attribution baselines and faithfulness checks.",
        color: "#10a88a",
      },
      {
        id: "p3",
        name: "Evaluation protocol",
        description:
          "Prepare patient-level splits, overlap metrics and ablation design.",
        color: "#e99a37",
      },
    ],
    tasks: [
      {
        id: "t1",
        title: "Define the attribution scalar target",
        projectId: "p2",
        status: "in-progress",
        priority: "high",
        due: date(2),
      },
      {
        id: "t2",
        title: "Specify U-Net input and output contracts",
        projectId: "p1",
        status: "in-progress",
        priority: "high",
        due: date(1),
      },
      {
        id: "t3",
        title: "Draft the patient-level evaluation protocol",
        projectId: "p3",
        status: "todo",
        priority: "medium",
        due: date(4),
      },
      {
        id: "t4",
        title: "Review dataset access and annotation criteria",
        projectId: "p1",
        status: "todo",
        priority: "high",
        due: date(-1),
      },
      {
        id: "t5",
        title: "Check Integrated Gradients completeness",
        projectId: "p2",
        status: "done",
        priority: "medium",
        due: date(-2),
      },
      {
        id: "t6",
        title: "Verify Dice and IoU on known masks",
        projectId: "p3",
        status: "done",
        priority: "low",
        due: date(-3),
      },
      {
        id: "t7",
        title: "Document preprocessing and class labels",
        projectId: "p1",
        status: "todo",
        priority: "low",
        due: date(7),
      },
      {
        id: "t8",
        title: "Plan baseline and perturbation ablations",
        projectId: "p2",
        status: "in-progress",
        priority: "medium",
        due: date(5),
      },
    ],
    experiments: [],
    profile: {
      name: "Demo Researcher",
      email: "researcher@example.com",
      role: "Medical imaging researcher",
      weeklyGoal: 12,
    },
    notifications: [
      {
        id: "n1",
        message:
          "Welcome to MedXAI. Synthetic phantoms are ready; no model experiments have been recorded.",
        read: false,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}
