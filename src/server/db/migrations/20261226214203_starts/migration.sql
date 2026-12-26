CREATE TABLE "starts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"commit" text NOT NULL,
	"deploy_number" integer NOT NULL,
	"started_at" timestamp with time zone NOT NULL
);
