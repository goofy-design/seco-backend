import { Request, Response } from "express";
import { Judge } from "@/models/Judge";
import { supabase } from "@/config/supabase";

class JudgeController {
  async getByEventIdAndJudgeId(req: Request, res: Response) {
    const { eventId, judgeId } = req.params;
    const { data: applications, error: appError } = await supabase
      .from("event_applications")
      .select("*")
      .eq("event_id", eventId)
      .eq("judge_id", judgeId);
    if (appError) throw appError;
    const { data: eventData, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .single();

    if (!applications || applications.length === 0) return [];
    for (const application of applications) {
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", application.user_id)
        .single();
      if (userError) throw userError;
      application.user = user || null;
      const { data: response, error: responseError } = await supabase
        .from("responses")
        .select("*")
        .eq("application_id", application.id);

      if (response && response.length > 0) {
        application.response = response;
        for (const res of response) {
          if (res.files && Array.isArray(res.files) && res.files.length > 0) {
            const { data: files, error: filesError } = await supabase
              .from("files")
              .select("id, name, storage_path")
              .in("id", res.files);
            if (!filesError && files) {
              res.filesData = files;
            }
          }

          if (
            res.folders &&
            Array.isArray(res.folders) &&
            res.folders.length > 0
          ) {
            const { data: folders, error: foldersError } = await supabase
              .from("folders")
              .select("id, name")
              .in("id", res.folders);
            if (!foldersError && folders) {
              res.foldersData = folders;
            }
          }
        }
      } else {
        application.response = null;
      }
      if (responseError) throw responseError;
    }
    return res.status(200).json({ data: applications, event: eventData });
  }
  async reviewApplication(req: Request, res: Response) {
    const { applicationId } = req.params;
    // const { status, comment } = req.body;
    // const payload = {
    //         application_id: applicationId,
    //         judge_id: judgeId,
    //         evaluation_scores: scores,
    //         judge_comment: comment,
    //         final_score: Math.round(finalScore * 100) / 100, // Round to 2 decimal places
    //         review_date: new Date().toISOString(),
    //         criteria_scores:
    //           eventData?.evaluation_criteria?.map((criteria) => ({
    //             name: criteria.name,
    //             score: scores[criteria.name] || 0,
    //             weight: criteria.weight,
    //           })) || [],
    //       };
    const {
      status,
      judge_comment,
      evaluation_scores,
      final_score,
      review_date,
    } = req.body;
    try {
      const { data, error } = await supabase
        .from("event_applications")
        .update({
          status,
          judge_comment,
          review_date,
          evaluation_scores,
          final_score,
        })
        .eq("id", applicationId)
        .select()
        .single();

      if (error) throw error;

      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getAllUsers(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { data, error } = await supabase
        .from("judge")
        .select("*")
        .eq("event_id", id);
      if (!data || data.length === 0) {
        return res
          .status(200)
          .json({ error: "No judges found for this event.", data: [] });
      }
      for (const judge of data) {
        const { data: user, error: userError } = await supabase
          .from("event_applications")
          .select("*")
          .eq("event_id", id)
          .eq("judge_id", judge.id);
        if (!user || user.length === 0) {
          judge.user = [];
          continue;
        }
        for (const app of user) {
          const { data: userData, error: userDataError } = await supabase
            .from("users")
            .select("*")
            .eq("id", app.user_id)
            .single();
          app.userData = userData || null;
          if (userDataError) throw userDataError;
        }

        if (userError) throw userError;
        judge.user = user || null;
      }
      console.error("Error fetching judges:", error);
      if (error) throw error;
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async addJudge(req: Request, res: Response) {
    try {
      const judgeData = req.body;
      const { data, error } = await supabase
        .from("judge")
        .insert([judgeData])
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ ...data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async editJudge(req: Request, res: Response) {
    const { id } = req.params;
    const judgeData = req.body;

    try {
      const { data, error } = await supabase
        .from("judge")
        .update(judgeData)
        .eq("id", id)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({ error: "Judge not found" });
      }

      return res.status(200).json({ judge: data[0] });
    } catch (error: any) {
      console.error("Error editing judge:", error);
      res
        .status(400)
        .json({ error: "Error editing judge", details: error.message });
    }
  }

  async assignJudge(req: Request, res: Response) {
    const { id } = req.params;
    const { batchSize, assignmentMethod, category, status } = req.body;

    try {
      // Validate required parameters
      if (!batchSize || !assignmentMethod) {
        return res.status(400).json({
          error: "batchSize and assignmentMethod are required",
        });
      }

      // Get all event applications for this event
      const { data: applications, error: appError } = await supabase
        .from("event_applications")
        .select("*")
        .eq("event_id", id)
        .eq("status", status);

      if (appError) {
        throw appError;
      }

      if (!applications || applications.length === 0) {
        return res.status(404).json({
          error: "No applications found for this event",
        });
      }

      // Get all judges for this event
      const { data: judges, error: judgeError } = await supabase
        .from("judge")
        .select("*")
        .eq("event_id", id);

      if (judgeError) {
        throw judgeError;
      }

      if (!judges || judges.length === 0) {
        return res.status(404).json({
          error: "No judges found for this event",
        });
      }

      let assignments: any[] = [];

      if (assignmentMethod === "Random") {
        // Random assignment: assign batchSize applications to each judge sequentially
        const shuffledApplications = [...applications].sort(
          () => Math.random() - 0.5
        );

        const judgesPool = [...judges];
        let applicationIndex = 0;

        // Assign batchSize applications to each judge sequentially
        for (
          let judgeIdx = 0;
          judgeIdx < judgesPool.length &&
          applicationIndex < shuffledApplications.length;
          judgeIdx++
        ) {
          const currentJudge = judgesPool[judgeIdx];
          const applicationsForThisJudge = Math.min(
            batchSize,
            shuffledApplications.length - applicationIndex
          );

          for (let i = 0; i < applicationsForThisJudge; i++) {
            assignments.push({
              applicationId: shuffledApplications[applicationIndex].id,
              judgeId: currentJudge.id,
            });
            applicationIndex++;
          }
        }
      } else if (assignmentMethod === "By Category & Expertise") {
        // Category-based assignment
        if (!category) {
          return res.status(400).json({
            error:
              "category is required for 'By Category & Expertise' assignment method",
          });
        }

        // Filter judges by category/expertise
        const categoryJudges = judges.filter(
          (judge) =>
            judge.expertise &&
            (Array.isArray(judge.expertise)
              ? judge.expertise.includes(category)
              : judge.expertise === category)
        );

        if (categoryJudges.length === 0) {
          return res.status(404).json({
            error: `No judges found with expertise in category: ${category}`,
          });
        }

        let applicationIndex = 0;

        // Assign batchSize applications to each qualified judge sequentially
        for (
          let judgeIdx = 0;
          judgeIdx < categoryJudges.length &&
          applicationIndex < applications.length;
          judgeIdx++
        ) {
          const currentJudge = categoryJudges[judgeIdx];
          const applicationsForThisJudge = Math.min(
            batchSize,
            applications.length - applicationIndex
          );

          for (let i = 0; i < applicationsForThisJudge; i++) {
            assignments.push({
              applicationId: applications[applicationIndex].id,
              judgeId: currentJudge.id,
            });
            applicationIndex++;
          }
        }
      } else {
        return res.status(400).json({
          error:
            "Invalid assignment method. Use 'Random' or 'By Category & Expertise'",
        });
      }

      // Update event_applications with judge assignments
      const updatePromises = assignments.map(async (assignment) => {
        const { error } = await supabase
          .from("event_applications")
          .update({ judge_id: assignment.judgeId })
          .eq("id", assignment.applicationId);

        if (error) {
          throw error;
        }

        return assignment;
      });

      await Promise.all(updatePromises);

      const successResponse = {
        message: `Successfully assigned ${assignments.length} applications to judges`,
        assignments: assignments.length,
        method: assignmentMethod,
      };

      return res.status(200).json(successResponse);
    } catch (error: any) {
      return res.status(500).json({
        error: "Failed to assign judges",
        details: error.message,
      });
    }
  }
}

export default new JudgeController();
