# Soy Boys: the theory

This guide explains the ideas behind [PLAN.md](PLAN.md). What the app does is in [APP_DESCRIPTION.md](APP_DESCRIPTION.md), and how it looks is in [DESIGN.md](DESIGN.md). Don't read it front to back. Each section says which stage needs it, so read it then.

Sections 1 to 6 are networking. Section 7 is AWS permissions. Section 8 is app sign-in. Sections 9 to 14 are containers and EKS. Sections 15 to 19 are about running it all. Sections 20 to 23 go with the CI pipeline and the three workshops. Sections 24 to 27 cover email, scheduled jobs, building for phones and computers, and looking after a server. Section 28 is for the Android app you'll build later. Section 29 covers reading recipes with an AI model.

## 1. One request, end to end

*Stage 4, and again in stage 8*

Everything in this project answers one question: how does a tap on your phone, or a click on your computer, become a row in a database, and what can stop it?

Here is the Home version:

| Step | What happens | What can go wrong |
|---|---|---|
| 1 | Your phone or computer asks DNS for the address of your domain | Wrong or missing DNS record |
| 2 | It opens a TCP connection to that address on port 443 | No route, or a security group blocks it |
| 3 | It agrees encryption with Caddy, which proves it owns the domain | Expired or wrong certificate |
| 4 | Caddy passes the HTTP request to your app on port 3000 | App isn't running |
| 5 | Your app reads the session cookie and finds the user | Not signed in |
| 6 | Your app checks that the user belongs to the kitchen | Not allowed |
| 7 | Your app opens a connection to Postgres on port 5432 | Security group, wrong address or wrong password |
| 8 | Postgres writes the row and the reply travels back | Bad query or full disk |

Notice that the checks are different in kind. Step 2 asks "may this packet arrive?" Step 6 asks "may this person do this?" A network rule can't answer the second question, and your app never sees traffic the first one stopped.

When something fails, find the step. Don't change settings at random.

## 2. IP addresses and CIDR

*Stage 4*

An IPv4 address is four numbers from 0 to 255, such as `10.20.0.15`. Underneath, it's 32 bits.

CIDR notation describes a range. In `10.20.0.0/16`, the `/16` means the first 16 bits are fixed. The other 16 can vary, so the range has 2^16 = 65,536 addresses.

| Range | Fixed part | Addresses |
|---|---|---:|
| `10.20.0.0/16` | `10.20` | 65,536 |
| `10.30.32.0/20` | First 20 bits | 4,096 |
| `10.20.20.0/24` | `10.20.20` | 256 |
| `203.0.113.7/32` | Everything | 1 |
| `0.0.0.0/0` | Nothing | Every address |

A bigger number after the slash means a smaller range. AWS keeps five addresses in every subnet for itself, so a `/24` gives you 251.

Addresses starting `10.` are private. Internet routers don't carry them, so millions of networks can reuse the same ones. The catch comes when you connect two networks that chose the same range, because neither can tell which side `10.0.0.5` is on. That's why Home and Lab use different ranges.

**Ports** pick a program on a machine. The address finds the building and the port finds the flat. 443 is HTTPS, 80 is HTTP, 5432 is Postgres, 53 is DNS, 587 is sending email and 22 is SSH.

## 3. VPCs, subnets and routes

*Stage 4*

A **VPC** is your own private network inside AWS. Nothing gets in or out until you add a way.

A **subnet** is a slice of the VPC's addresses in one Availability Zone. A zone is one or more separate data centres. You use two so that one failing doesn't take everything down. RDS and load balancers insist on two.

A **route table** is a list of directions for traffic leaving a subnet:

```text
10.20.0.0/16   local             stay inside the VPC
0.0.0.0/0      internet gateway  everything else goes to the internet
```

The most specific match wins. Traffic to `10.20.20.9` matches both lines, and `/16` is more specific than `/0`, so it stays local.

An **internet gateway** connects the VPC to the internet.

### What makes a subnet public

Only its route table. There are three kinds in this project:

| Kind | Route for `0.0.0.0/0` | Used for |
|---|---|---|
| Public | Internet gateway | Home server, load balancer, NAT gateway |
| Private | NAT gateway | EKS nodes |
| Isolated | None | Databases |

For the internet to reach a machine, all of these must be true:

1. Its subnet has a route to an internet gateway.
2. It has a public IP address.
3. Its security group allows the traffic.
4. Its subnet's network ACL allows the traffic.
5. Something is listening on the port.

Your database fails the first three on purpose. If you get one wrong by accident, the others still protect it.

## 4. NAT gateways and VPC endpoints

*Stages 4 and 7*

EKS nodes need to download images and call AWS, but nobody on the internet should be able to connect to them.

A **NAT gateway** solves this. It sits in a public subnet with a public address. Nodes send outbound traffic to it, it swaps in its own address, and it remembers who asked so it can return the reply. Nobody outside can start a connection through it.

This is why customers ask for "your outbound IP". Everything behind a NAT gateway appears to come from one address, which they can put in an allowlist.

It costs money per hour and per gigabyte. A **VPC endpoint** is a private route to an AWS service that skips it:

| Type | How it works | Cost |
|---|---|---|
| Gateway endpoint | An extra line in the route table. S3 and DynamoDB only | Free |
| Interface endpoint | A private address in your subnet for one AWS service | Hourly and per gigabyte |

The lab uses the free S3 one. ECR stores image layers in S3, so it helps with every image download.

Home doesn't need NAT. The server is in a public subnet, and the database never calls out.

## 5. Security groups

*Stages 4, 8 and 9*

A **security group** is a firewall attached to a network interface. A network interface is a virtual network card. Servers, databases, load balancers and pods all have one.

### Five rules that explain almost everything

**1. You can only allow.** There are no deny rules. Anything not allowed is dropped. If an interface has several groups, their rules add together.

**2. They're stateful.** If a connection is allowed in, its replies are allowed out automatically. So think only about who *starts* the connection. `home-db` has no outbound rules and still answers queries.

**3. A rule can name another group.** Compare these:

```text
Allow 5432 from 10.20.0.0/24     anything in that subnet
Allow 5432 from home-web         anything wearing the home-web badge
```

The second is better. Replace the server and it still works, because the new one wears the same badge. Put something else in the subnet and it gets nothing. This is the most useful idea in AWS networking.

**4. They work at the interface, not the subnet edge.** Two servers in the same subnet still can't talk unless a rule allows it.

**5. Changes don't always cut existing connections.** AWS tracks open connections, and a tracked one can carry on after you remove its rule. Your app keeps a pool of database connections open, so it may seem fine for a while. Restart the app to test a new connection.

### Both ends must agree

For the app to reach Postgres, the app's group must allow 5432 **out** and the database's group must allow 5432 **in**. New groups made in the console allow everything out, so people forget about the first half. OpenTofu removes that default rule, so you'll meet it early.

### Timed out or refused?

This is the most useful clue you'll get:

| Symptom | Usually means |
|---|---|
| It hangs, then times out | Something dropped the packet: security group, network ACL or route |
| Connection refused, straight away | You reached the machine, but nothing is listening on that port |
| Name can't be resolved | DNS. The connection never started |
| 401 or 403 | The network is fine. It's a permission problem |
| Password authentication failed | The network is fine, and you reached Postgres |

### Network ACLs

A network ACL is a second firewall around a whole subnet. It can deny as well as allow. It's **stateless**, so replies need their own rule. Replies go to a random high port, which makes these fiddly. The default one allows everything. Leave it, and use security groups.

### Things security groups don't do

- They don't check who a person is.
- They don't look inside requests.
- They don't filter traffic to the VPC's built-in DNS server or the metadata service.

Read more: [AWS security group rules](https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html) and [connection tracking](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html).

## 6. DNS and TLS

*Stage 4*

**DNS** turns a name into an address. An `A` record points a name at an IPv4 address. Home uses one. AWS has an extra kind called an **alias**, which points at an AWS resource whose addresses can change. The lab's load balancer uses that.

Every record has a TTL, which is how long others may remember the answer. If you change a record and nothing happens, an old answer is probably still cached.

**TLS** is the S in HTTPS. It does two jobs: it encrypts the traffic, and it proves the server really owns the name.

The proof is a **certificate**, signed by an authority your phone or computer already trusts. To get one, you must show you control the domain:

| | Home | Lab |
|---|---|---|
| Who gets the certificate | Caddy, from a public authority such as Let's Encrypt | AWS Certificate Manager |
| How you prove control | The authority connects to your server | You add a DNS record |
| Where encryption ends | Caddy, on your server | The load balancer |
| Who renews it | Caddy | AWS |

"Where encryption ends" matters. In the lab, traffic from the load balancer to the pod is plain HTTP inside your VPC. That's common, but some customers require encryption all the way.

**TLS inspection**, which you'll meet with enterprise customers, is a company proxy that ends the encryption, reads the traffic and re-encrypts it with its own certificate. Tools fail unless they trust that company's certificate authority.

## 7. IAM: who can do what in AWS

*Stages 0, 5 and 8*

IAM answers: may this **principal** do this **action** on this **resource**?

- A **user** is a long-lived identity, usually for a person.
- A **role** is a set of permissions that somebody or something borrows for a while. It has no password.
- A **policy** is a JSON document listing what's allowed or denied.

Everything is denied unless a policy allows it. An explicit deny beats any allow.

### Every role has two policies

People mix these up constantly:

| Policy | Question | Example |
|---|---|---|
| Trust policy | Who may borrow this role? | GitHub Actions, from my repository's `main` branch |
| Permission policy | What can they do once they have it? | Push images to one registry |

A role with a generous trust policy and tight permissions is still risky, and so is the reverse.

### Four things in this project borrow roles

| Who | How it proves its identity |
|---|---|
| You | Sign in with a password and MFA through `aws login` |
| The Home server | AWS knows which server it is, and offers credentials at a local metadata address |
| GitHub Actions | GitHub signs a token saying which repository and branch is running |
| An app pod | EKS knows which service account the pod uses |

None of them stores a key. They all get temporary credentials that expire.

There's one exception. Sending email through SES over SMTP needs a long-lived password, which belongs to an IAM **user**. That user can only send email, so a leak can't touch anything else. [Section 24](#24-email) explains why it's worth it. The Factory key that reads recipes is long-lived too, but it isn't an AWS one. [Section 29](#29-getting-steps-out-of-a-recipe) covers that.

### GitHub and OIDC

1. Your workflow asks GitHub for a signed token.
2. The token says things like "repository `ben/soy-boys`, branch `main`".
3. The workflow sends it to AWS.
4. AWS checks GitHub's signature, then checks your trust policy's conditions.
5. AWS returns temporary credentials.

The **condition** is what protects you. Anyone can get a valid GitHub token for their own repository. If you trust GitHub but forget to name your repository, you've trusted everyone on GitHub.

### Network permission and IAM permission are separate

To read a secret, your app needs a network path to Secrets Manager **and** an IAM policy that allows it. Block the first and you get a timeout. Block the second and you get `AccessDenied`. That difference tells you where to look.

## 8. Signing in to your app

*Stage 2*

Your Day 11 notes go deeper than this. Here's how it applies.

IAM controls who can use **AWS**. This section controls who can use **your app**. Your friends will have an app account and no AWS account.

### What happens when you click "Sign in with Google"

1. Your app sends you to Google with its client ID, a redirect address and a random value called `state`.
2. You sign in at Google. Your app never sees the password.
3. Google sends you back to your redirect address with a short-lived code.
4. Your **server** swaps the code for tokens, using its client secret. This happens away from the browser.
5. Your app checks who you are, finds or creates your user, and creates a session.
6. Your browser gets a cookie holding the session token.

Google only accepts redirect addresses you registered in advance. Without that, an attacker could have the code sent to their own site. The `state` value ties the reply to the request you started.

### Sessions

The cookie holds a random token. The details live in your `session` table. On every request, your server looks up the token.

The alternative is a signed token (JWT) that carries its own details and needs no lookup. It's harder to cancel early. For one app and one database, a session table is simpler, and deleting a row signs someone out. (Better Auth can also cache sessions in a cookie. Leave that off, or the sign-out may be delayed.)

Cookie settings to check:

| Setting | Protects against |
|---|---|
| `HttpOnly` | Scripts on the page reading the cookie |
| `Secure` | Sending it without encryption |
| `SameSite=Lax` | Many attacks where another site sends requests as you |

### Authorisation is the part people get wrong

Being signed in proves who you are. It doesn't prove the batch is yours.

```ts
// Wrong: any signed-in user can read any batch
db.query.batches.findFirst({ where: eq(batches.id, id) })

// Right: the kitchen is part of the question
db.query.batches.findFirst({
  where: and(eq(batches.id, id), eq(batches.kitchenId, kitchenId)),
})
```

The second is only right if you've already checked that the user belongs to `kitchenId`. Hiding a button isn't a check either, because anyone can send the request directly.

Check everything the request mentions, not only the ID in the address. Suppose you add a koji batch as an ingredient in your amazake. The amazake is yours, but is the koji? If the server only checks the amazake, someone could link to your koji and read its name.

## 9. Containers

*Stage 3*

An **image** is a packaged filesystem with your app and everything it needs. A **container** is a running process that uses it. One image can start many containers, as one jar of koji spores can start many batches.

A container isn't a small virtual machine. It shares the host's kernel, and Linux gives it a restricted view of files, processes and network. That makes it light. It also means the walls are thinner than a VM's, which is why Factory's OpenCompute adds gVisor around untrusted code.

Things that catch people out:

- **`localhost` means this container.** Another container has its own. Use the other's service name.
- **Files disappear with the container.** Keep anything important in Postgres or S3.
- **Layers are permanent.** If you copy in a secret and delete it in a later step, it's still in the image.
- **The small base images are different inside.** Alpine uses a C library called musl, and most Linux programs expect glibc. A ready-made program can fail to start there with a confusing "not found", even though the file exists. That's why this app uses a Debian image.
- **Processor type matters.** An `arm64` image won't start on an `amd64` server.
- **Tags can move.** `latest` could be anything. A Git commit tag tells you exactly what's running.

## 10. Kubernetes in one page

*Stage 6*

You tell Kubernetes what you want, and it keeps working to make that true. You say "two copies of this app". If one dies, it starts another. This loop of comparing wanted and actual is called **reconciliation**, and nearly everything in Kubernetes works this way.

| Object | What it is | In this project |
|---|---|---|
| Pod | One or more containers that share an address | One copy of the app |
| Deployment | Keeps a number of identical pods running, and replaces them gradually | The app |
| Service | A stable name and address in front of changing pods | `soy-boys` on port 3000 |
| Job | Runs once until it succeeds | Database migrations |
| CronJob | Runs a Job on a schedule | Sending due emails, in kind only |
| ConfigMap | Ordinary settings | App address |
| Secret | Sensitive settings. Encoded, which isn't the same as encrypted | kind only |
| Namespace | A folder for names and rules | `ferments` |
| ServiceAccount | An identity for pods | How the app gets AWS permissions |
| Node | A machine that runs pods | One `m7g.large` |

**Labels** connect things. A Service sends traffic to pods whose labels match its selector. If they don't match, you get no error. The Service simply has nowhere to send traffic. Check with `kubectl get endpointslices`.

### Three health questions

| Probe | Question | If it fails |
|---|---|---|
| Startup | Has it finished starting? | Wait, then restart |
| Readiness | Can it take traffic now? | Stop sending traffic. Don't restart |
| Liveness | Is it stuck? | Restart it |

Never check the database in liveness. If Postgres went down, Kubernetes would restart every healthy pod again and again, and make the problem worse.

### Requests and limits

A **request** is what the scheduler sets aside. A **limit** is the maximum. Go over the memory limit and the container is killed (`OOMKilled`). Go over the CPU limit and it's slowed down.

## 11. EKS: what AWS runs and what you run

*Stage 7*

A cluster has two halves. The **control plane** stores what you want and makes decisions. The **nodes** run your pods.

| AWS runs | You run |
|---|---|
| The Kubernetes API and its database | Node size, number and updates |
| Control plane backups and availability | Networking, add-ons and versions |
| | Your app, permissions and security rules |

The control plane lives in AWS's own network. It places a few network interfaces in your subnets to reach your nodes. You can reach the API through a public address, a private one or both. You'll use both, with the public one limited to your IP.

### Every pod gets a real VPC address

This is unusual, and it's important. Many Kubernetes setups give pods addresses from a hidden network. EKS uses the **VPC CNI** plugin, which gives each pod an address from your subnet.

What follows from that:

- Load balancers can send traffic straight to a pod.
- Subnets can run out of addresses, so make them big.
- The node type limits the number of pods. An `m7g.large` supports three interfaces with ten addresses each, or [29 pods](https://github.com/aws/amazon-vpc-resource-controller-k8s/blob/master/pkg/aws/vpc/limits.go) with default settings.
- Pods normally use the node's network interface, so they also share **its security group**. Stage 9 fixes that.

### Two permission systems

| | IAM | Kubernetes RBAC |
|---|---|---|
| Controls | AWS actions, such as reading a secret | Kubernetes actions, such as deleting a pod |
| You connect them with | EKS access entries | |

Being an AWS admin doesn't automatically let you use `kubectl`. An access entry links your AWS identity to Kubernetes permissions.

For pods, **Pod Identity** goes the other way. It links a Kubernetes service account to an AWS role. A small agent on each node hands the pod temporary credentials.

Set the metadata hop limit to 1 as well. Otherwise a pod could ask the node's metadata address for the **node's** credentials and skip Pod Identity.

## 12. From load balancer to pod

*Stage 8*

| Piece | Job |
|---|---|
| Load balancer (ALB) | Accepts HTTPS from the internet in two zones |
| Listener | A port and what to do with it. 443 forwards, 80 redirects to 443 |
| Target group | The list of places to send traffic, with a health check |
| Load Balancer Controller | A program in your cluster that keeps that list correct |
| `TargetGroupBinding` | Tells the controller which Service belongs to which target group |

When a pod is replaced, its address changes. The controller sees that and updates the target group. With the `ip` target type, traffic goes from the load balancer directly to the pod.

More often you'll see this done with an **Ingress** object, or the newer **Gateway API**. You write a Kubernetes file and the controller creates the whole load balancer. That's convenient, but it hides the parts you're here to learn. Behind the scenes, the controller [uses a `TargetGroupBinding` too](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/guide/targetgroupbinding/targetgroupbinding/).

There are two health checks, and they're separate. Kubernetes readiness decides whether the pod belongs to the Service. The target group's check decides whether the load balancer sends it traffic. A pod can pass one and fail the other.

One surprise: if **every** target is unhealthy, the load balancer [sends traffic to all of them anyway](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html). It assumes the health check might be the thing that's wrong. So a site can work perfectly while AWS shows it as completely unhealthy.

| Browser sees | Usually means |
|---|---|
| 502 | The load balancer reached a pod but got a bad reply or a dropped connection |
| 503 | The target group has no targets |
| 504 | The pod didn't answer in time, often because of a security group |

## 13. Pod security groups and network policies

*Stage 9*

By default, every pod on a node shares the node's security group. If `lab-db` allows that group, then **any** pod can reach the database, including a compromised one.

**Pod security groups** give chosen pods their own network interface and their own group. Then `lab-db` can allow `lab-app` and nothing else.

Moving a pod to its own group removes permissions it had without you noticing:

| It needs | Because |
|---|---|
| 3000 in from the load balancer | Real traffic |
| 3000 in from the cluster group | The node runs the health probes |
| 53 out to the cluster group, and allowed in there | DNS runs in pods that still use the cluster group |
| 5432 out to the database | Queries |

DNS is the one everyone forgets. The error says a name can't be found, so it doesn't look like a firewall problem.

In `standard` mode, traffic leaving the VPC uses the **node's** security group, not the pod's. So `lab-app` can't restrict which websites the app calls. You'd need a network policy or a proxy for that.

**Network policies** are Kubernetes' own firewall rules:

| | Security group | Network policy |
|---|---|---|
| Lives in | AWS | Kubernetes |
| Identifies things by | Security group or address range | Pod labels, namespaces or address range |
| Best at | Pod to AWS resource, such as RDS | Pod to pod |
| By default | Denies | Allows, until a policy selects the pod |
| Visible to | Network team | App team |

A network policy can't name a security group. To allow the load balancer, you allow the public subnets' address ranges.

A connection has to pass both. Use security groups for the edge of the cluster, and network policies for traffic inside it.

## 14. Secrets

*Stages 4 and 8*

A secret is anything that gives access by itself, such as a password or the Google client secret. An address or a client ID isn't one.

[The plan lists all six](PLAN.md#where-the-secrets-live). Each one takes the same route, at Home and in the lab:

1. The secret lives in Secrets Manager.
2. A role may read it. At Home that's the server's role, and in the lab it's the pod's.
3. Something reads it with that role and leaves it as a file. At Home it's a small script, and in the lab it's an EKS add-on.
4. The app reads the file when it starts.

Notice what's missing: a password for Secrets Manager itself. The role is what ends the chain. Otherwise you'd need a secret to protect your secrets.

The lab is a little stricter. At Home, anything that takes over the server can read every secret the server can. In the lab, each pod only gets its own.

Three places secrets leak: Git history, image layers and logs. OpenTofu state is the fourth, and people miss it. State can contain passwords in plain text, so the bucket must be private and encrypted. Let RDS create its own admin password in Secrets Manager, so OpenTofu never sees it.

If a secret leaks, **replace it**. Deleting the commit isn't enough.

Give the app its own database user with only the access it needs. Keep the admin user for administration.

## 15. Infrastructure as code

*Every stage from 0*

You describe what should exist, and OpenTofu works out the changes. It compares three things:

- **Code:** what you want.
- **State:** what it believes it created.
- **Reality:** what AWS says exists.

If you change something in the console, reality moves away from the code. That's **drift**. The next plan offers to undo your change.

Read every plan before you apply it:

| Symbol | Meaning |
|---|---|
| `+` | Create |
| `~` | Change in place |
| `-` | Destroy |
| `-/+` | Destroy and recreate. Stop and think, especially for a database |

**State is precious.** Lose it and OpenTofu forgets what it made. That's why it's in a versioned bucket. A lock stops two runs from changing it at once.

Splitting the code into `shared`, `home` and `lab` gives each its own state. A mistake in one can only damage that one. People call this limiting the blast radius.

## 16. Deployments

*Stages 5 and 10*

Build an image **once**, tag it with the Git commit, and run that same image everywhere. Rolling back means running an older tag.

There are two ways to deliver it:

| | Push (Home) | Pull, or GitOps (Lab) |
|---|---|---|
| How | GitHub connects to AWS and runs a deploy | Argo CD in the cluster watches Git and applies changes |
| Who needs access | GitHub needs access to your server | The cluster needs to read Git |
| Manual changes | Nobody notices | Shown as out of sync, and can be reversed |
| Roll back | Run the old tag | Revert the commit |

Pull is safer for a private cluster because connections only go **out**. You don't have to open the Kubernetes API to GitHub.

A rolling update starts new pods, waits until they're ready and then stops old ones. For a short time **both versions are running**. That affects how you change the database.

## 17. Database changes and backups

*Stage 5*

Because old and new code overlap, a migration must work with both. Renaming `temp` to `temperature_c` in one step breaks the old version while it's still running.

Use expand and contract:

1. **Expand.** Add the new column. Old code ignores it.
2. **Move.** Deploy code that writes to both, and copy the old data across.
3. **Contract.** Once nothing uses the old column, remove it.

Run migrations once per release, before the new app starts. If each pod ran them on start, two pods could collide.

For backups, know three numbers:

- **How much can you lose?** With RDS automatic backups, you can usually restore to within about the last five minutes.
- **How long can you be down?** Time yourself when you do the restore. That's your real answer.
- **How late can you notice?** If you delete a miso in March and find out in June, a 35-day backup has already forgotten it.

The third one is easy to miss, and long ferments make it matter. So the plan uses two kinds of backup:

| | RDS automatic backup | `pg_dump` file |
|---|---|---|
| What it is | A copy of the whole database server's storage | The tables and rows, written to a file |
| Restores to | A new RDS database | Any Postgres of the same version or newer, including one on your Mac |
| Goes back to | Any moment in the last 35 days | The moment it was made |
| Kept for | 35 days at most | As long as you like |
| Good for | "Undo this morning" | "What did that batch say last spring?" |

Keep copies in more than one place. A copy in the same AWS account doesn't help if you lose the account. And don't let the server delete its own backups, because anyone who breaks into it could delete them too.

**Download my data** in the app is different again. It's for people, and holds only their kitchen. It isn't a full backup, because it leaves out users and photos.

A restore always creates a **new** database with a new address. It doesn't rewind the old one.

RDS backups copy everything, including sessions and database passwords. That's why the plan clears them in the lab. Treat every backup file as carefully as the live database.

## 18. Finding faults

*Stage 9*

Work from the outside in and stop at the first thing that fails:

| Question | Check |
|---|---|
| Does the name resolve? | `dig lab.example.com` |
| Does the port open? | `nc -vz lab.example.com 443` |
| Does TLS work? | `curl -v https://lab.example.com` |
| Are the targets healthy? | Target group in the AWS console |
| Are the pods ready? | `kubectl get pods -n ferments` |
| Why not? | `kubectl describe pod`, and read Events at the bottom |
| What does the app say? | `kubectl logs`, adding `--previous` after a restart |
| Does the Service have pods? | `kubectl get endpointslices -n ferments` |
| Can the pod reach the database? | `kubectl debug` with a network tools image |
| Did a firewall drop it? | VPC flow logs, looking for `REJECT` |

A debug container added to an existing pod shares that pod's network, so it tests the right security group. A separate test pod might not.

**VPC flow logs** record connections as `ACCEPT` or `REJECT`. They show addresses and ports, not content. If you see no record at all, the traffic probably never arrived, so look at DNS and routes.

**Reachability Analyzer** tells you which rule or route blocks a path. It costs [$0.10 per analysis](https://aws.amazon.com/vpc/pricing/). Try to find the answer yourself first.

| Pod status | Look at |
|---|---|
| `Pending` | Not enough CPU, memory or pod slots |
| `ImagePullBackOff` | Wrong tag, no registry permission or no route out |
| `ContainerCreating` for a long time | A secret that won't mount, or no address available |
| `CrashLoopBackOff` | The app starts and dies. Read the logs |
| `Running` but not ready | The readiness check, often the database |

## 19. How this maps to OpenCompute

*After stage 9*

OpenCompute runs Droid computers inside a customer's own cloud account. Your October lab design uses the same building blocks:

| Your lab | OpenCompute on EKS |
|---|---|
| Argo CD connects out to GitHub | The control plane connects out to Factory. Nothing connects in |
| NAT gateway | The way out to Factory and the image registry |
| App pods | Sandboxed pods for Droid, isolated with gVisor |
| RDS Postgres | Aurora Postgres |
| Photo bucket | S3 storage |
| Pod Identity and Secrets Manager | IAM roles and Secrets Manager |
| Node size and pod limits | How many Droid computers fit |

Questions you'll be able to answer from experience:

- Do we need to open inbound ports?
- Which outbound IP address should we allow?
- What happens if our proxy inspects TLS?
- Why does it need private subnets in two zones?
- Can one sandbox reach our production database?

Check product specifics against the current Factory docs before you tell a customer. OpenCompute changes quickly.

## 20. CI: what happens when you push

*Stage 1, then workshop A*

Your Day 2 notes explain why CI exists. This is what happens when it runs.

| Piece | What it is |
|---|---|
| Event | What starts it: a push, a pull request, a schedule |
| Workflow | One file in `.github/workflows/` |
| Job | A set of steps on its **own fresh machine** |
| Step | One command, or one action somebody else wrote |
| Runner | The machine. GitHub deletes its hosted ones after each job |

The fresh machine explains most CI surprises. Nothing from your Mac is there, and nothing from the previous job is either. If something works on your Mac and fails in CI, look for what your Mac has and the runner doesn't: an installed tool, an environment variable, an uncommitted file, a time zone or a different processor.

### Three ways to keep a file

| | Cache | CI artifact | Artifact repository |
|---|---|---|---|
| Purpose | Speed | Pass files between jobs, or look at them later | Keep and share releases |
| Example | Downloaded packages | A test report | A Docker image in ECR |
| If it vanishes | The next run is slower | You lose the report | You may not be able to deploy or roll back |

A cache must be safe to delete. If deleting it breaks the build, it's hiding a problem. You also can't change a cache once it's saved, so the key should come from the lockfile. When your dependencies change, the key changes and you get a new cache.

### What a pipeline is trusted with

A pipeline runs code from the internet and often holds permission to deploy. That makes it a good target.

- **Actions are other people's code.** In March 2026, attackers [moved the version tags](https://github.com/advisories/GHSA-69fq-xp46-6x23) of Trivy's popular security scanning action to malicious code. Pipelines that used a tag ran it. A full commit SHA can't be moved like that, although it doesn't protect you if the action itself downloads something bad.
- **Give the least permission.** The built-in `GITHUB_TOKEN` should only read code unless a job needs more.
- **Pull requests from forks are strangers' code.** GitHub [doesn't give them your secrets](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflows-in-forked-repositories), and their token is read-only. The `pull_request_target` event removes that protection. You don't need it here.
- **New package versions are the riskiest.** pnpm's [`minimumReleaseAge`](https://pnpm.io/settings/dependency-resolution#minimumreleaseage) setting refuses versions published too recently, so somebody else finds the bad one first.

### Reading a failure

1. Find the **first** error. Later ones are often caused by it.
2. Decide which kind it is: your code, the test, the pipeline or somebody else's service.
3. Run the same command on your Mac. If it passes, compare the two machines.
4. Fix the cause. Running it again until it passes teaches you to ignore red.

A test that sometimes fails with no code change is **flaky**. Fix it or delete it. One flaky test makes people doubt all the others.

### What green means

Green means the checks you wrote passed on the code you pushed. It doesn't mean the design is right, the checks were good, production has the right settings, or a migration will cope with real data. That's why deployment ends with its own check.

## 21. Artifact repositories and Artifactory

*Workshop B*

Git stores source code. An **artifact** is what you build from it, such as an image or a package. An **artifact repository** stores those. ECR does it for images. Artifactory does it for many kinds at once.

### Three kinds of repository

This is the part to remember. Everything else in Artifactory builds on it.

| Kind | What it does | If it were your shelf of ferments |
|---|---|---|
| Local | Stores what **you** make | Jars you fermented yourself |
| Remote | Fetches from the internet and keeps a copy | Shop-bought jars, restocked when needed |
| Virtual | One address in front of several local and remote ones | The cupboard door |

```text
developer or CI ──> virtual ──┬──> local    your own packages
                              └──> remote ──> npm or Docker Hub
                                     └── keeps a copy
```

Developers only use the virtual address. The platform team can change what's behind it without anybody noticing.

"Remote" catches people out. The repository is on the company's own Artifactory. What's remote is the place it copies from.

### Why companies want this

- **It keeps working** when npm or Docker Hub doesn't, for anything already copied.
- **Build machines don't need the open internet.** They only need to reach Artifactory.
- **There's one place to say no.** A security team can block a package for everyone.
- **They can trace things.** Build information links an artifact to the commit, the CI run and the dependencies that made it. When the next bad package appears, they can find who used it.

### Build once, then promote

You build an image once and test it. Then you **promote** the same image from a development repository to a production one. You don't build it again, because a second build might pick up something different.

The **digest** is how you check. It's a fingerprint of the content, such as `sha256:9f2c…`. A tag is a label that can move. If the digest is the same, the image is the same.

### Dependency confusion

Suppose your company has a private package called `ferment-utils`. An attacker publishes `ferment-utils` on public npm with a higher version number. A virtual repository that searches both could pick the attacker's.

There are two defences. Use a scope you own, such as `@yourcompany/ferment-utils`. And exclude your internal names from the remote repository, so it never asks the internet for them.

### What you'll hear from customers

| They say | It often means |
|---|---|
| "`npm install` works at home but not in the office" | The office blocks npm directly, and `.npmrc` isn't pointing at Artifactory |
| "We get a 401 from Artifactory" | The token is missing or expired. The network is fine |
| "We get a 404 for a package that exists" | It may be blocked, or not in that virtual repository |
| "The certificate isn't trusted" | Artifactory uses the company's own certificate authority. See [section 6](#6-dns-and-tls) |

A coding agent has the same needs as a developer here. If it can't reach Artifactory with a valid token, it can't install dependencies, so it can't run the tests. That's worth asking about before a pilot starts.

### Which edition

| Edition | npm | Docker | Cost |
|---|---|---|---|
| JFrog Container Registry, which you run | No | Yes | Free |
| Artifactory OSS, which you run | JFrog's pages disagree | No | Free |
| Cloud trial | Yes | Yes | Free for 14 days |
| Cloud Pro | Yes | Yes | [Listed at $150 a month](https://jfrog.com/pricing/), with a $50 offer when I checked |

Sonatype Nexus is the competitor you'll hear about most. It calls the three kinds hosted, proxy and group.

Read more: [JFrog on repository types](https://docs.jfrog.com/artifactory/docs/repository-management).

## 22. Sandboxing

*Workshop C*

A **sandbox** limits the damage code can do when you don't trust it. You need one when you didn't write the code, or can't predict it. A command chosen by an AI model counts.

### Layers in Linux

A container isn't one feature. It's several Linux features used together:

| Feature | What it limits | Without it |
|---|---|---|
| Namespaces | What a process can **see**: files, processes, network | It sees the whole machine |
| Cgroups | What it can **use**: memory, CPU, number of processes | It can starve everything else |
| Capabilities | Which parts of root's power it has | Root inside is far more dangerous |
| Seccomp | Which kernel calls it can make | More ways to attack the kernel |

All containers on a machine share **one kernel**. If code finds a bug in that kernel, the walls above may not hold. For your own code, that's an acceptable risk. For a stranger's code, you want a stronger wall:

| Approach | How it works | Trade-off |
|---|---|---|
| Ordinary container | Shares the host's kernel | Fast, with the weakest wall |
| [gVisor](https://gvisor.dev/docs/) | A second kernel, written in Go, answers the program's calls. Few reach the real one | Stronger. Some programs run slower or don't work |
| Small virtual machine, such as Firecracker | Each sandbox gets its own real kernel, separated by hardware | Strongest of the three. Needs virtualisation support |

### The wall isn't the whole answer

Imagine perfect gVisor isolation around an agent that has your production database password and open internet access. It can still read the data and send it anywhere. It never had to escape.

So ask five questions about any sandbox:

1. **Files.** What can it read and write?
2. **Network.** Where can it connect?
3. **Kernel.** What separates it from the host?
4. **Credentials.** What has it been given?
5. **Lifetime.** What's left when it finishes?

You already have tools for most of these. Pod security groups and network policies cover the second. Pod Identity and the metadata hop limit cover the fourth.

### Things that get called a sandbox and aren't

- **Asking for approval.** That decides whether a command runs. A sandbox decides what it can touch once it's running. You want both.
- **Running as a non-root user.** Useful, but it's one layer.
- **A Kubernetes namespace.** It organises names and rules. It has the same name as a Linux namespace and does a different job. On its own it blocks nothing on the network.

Two mistakes undo everything else. A **privileged** container has most of the walls switched off. Mounting the **Docker socket** lets the container ask Docker to start another one with full access to the host.

In Kubernetes, the `restricted` Pod Security Standard refuses pods that ask for risky settings. A **RuntimeClass** lets a pod choose gVisor, if the node has it installed.

## 23. Logs, metrics and traces

*Stages 3 and 5*

[Section 18](#18-finding-faults) finds faults you can reproduce. These help with ones you can't.

| | Answers | Example |
|---|---|---|
| Logs | What happened? | "Saving note failed: connection timeout" |
| Metrics | How much, and how often? | Errors per minute |
| Traces | Where did the time go? | 480 ms in total, of which 450 ms was one query |

A useful order is: a metric tells you something is wrong, a trace shows where, and a log says why.

A **request ID** ties them together. Create one when a request arrives, and put it in every log line for that request. Without it, two people using the app at once give you one confusing pile of logs.

**OpenTelemetry** is a standard way to produce all three. Your app sends them in one format, and you can change where they go later.

For alerts, choose what a user would notice. "The site is returning errors" is worth waking up for. "CPU is at 80%" usually isn't. If you ignore an alert twice, change it or delete it.

An alarm also needs somewhere to go. In AWS, a CloudWatch alarm sends a message to an **SNS topic**, and the topic emails everyone who has subscribed. A subscription does nothing until you click the link in its confirmation email. Until then the alarm goes off and nobody hears it.

Logs are a place where secrets leak, so decide what you'll record. A user ID is usually enough. An email address, cookie or token isn't needed.

## 24. Email

*Stages 1 and 4*

Your app doesn't deliver email itself. It hands each message to Amazon SES, and SES delivers it:

```text
app ──SMTP, port 587──> Amazon SES ──SMTP, port 25──> Gmail ──> your inbox
```

**SMTP** is the language mail servers speak. Port 587 is for handing over a message with a username and password, and the connection is encrypted. Port 25 is for passing mail between servers. Spammers abuse it, so EC2 throttles it.

### How Gmail knows it's really you

Anyone can type any "From" address, as they can on an envelope. Three DNS records let the receiver check:

| Record | Question it answers |
|---|---|
| **SPF** | Is this server allowed to send for this domain? |
| **DKIM** | Was this message signed by the domain, and is it unchanged? |
| **DMARC** | Does the "From" address match a domain that passed, and what should happen if it doesn't? |

DKIM uses a pair of keys. SES signs each message with the private one. The public one is reached through your DNS records, so Gmail can check the signature. Only somebody who controls the domain could have put those records there. It's the same idea as proving control for a TLS certificate.

Passing all three doesn't guarantee the inbox. Failing them is a good way to end up in spam.

### Test mode

New SES accounts can only send to addresses you've verified. AWS does this to stop spammers. For an app that emails only you, it's a useful limit: the worst a bug can do is annoy you.

### Why a stored password is acceptable here

SES can also be called with temporary AWS credentials, which is safer. SMTP is what lets the same code talk to Mailpit on your Mac and SES at Home. You accept one long-lived password, and make it worth very little by letting it only send email.

### Sending once is harder than it looks

Suppose the app sends an email and then crashes before it records that. Next time, should it send again?

| Order | If it crashes in between | Result |
|---|---|---|
| Send, then record | It doesn't know it sent | You may get two |
| Record, then send | It thinks it sent | You may get none |

No order fixes both, because SES and your database can't commit together. The app records first, so you never get two. If it stops halfway, it says it can't tell whether the email was sent. Today shows what's due either way, so a lost email doesn't lose the information.

## 25. Scheduled jobs

*Stages 4, 5 and 6*

A web app does work when somebody visits. Due emails and backups have to happen when nobody does, so something else must start them.

| Where | What starts it |
|---|---|
| Your Mac | You, by hand |
| Home | A systemd timer |
| kind | A Kubernetes CronJob |

You could put a timer inside the app. But two copies of the app would mean two timers, and a restart would lose track. An outside schedule that runs one short command is easier to see, test and fix.

Ask four questions about any scheduled job:

1. **What if it runs twice?** It should do no harm. The claim in the database takes care of that.
2. **What if a run is slow?** The next one shouldn't start on top of it. A systemd timer won't start a job that's still running. A CronJob needs `concurrencyPolicy: Forbid`.
3. **What if it misses one?** The next run should catch up. `email:due` looks for everything due **up to now**, not only in the last 15 minutes.
4. **What if it stops completely?** Nothing fails, so nothing complains. This is the dangerous one.

For the fourth, turn the alarm around. Don't wait for an error. Have the job report each success, and raise the alarm when the reports stop. People call this a dead man's switch.

Watch the time zone too. Servers usually run in UTC. The timer can run every 15 minutes without caring, and the app works out what 09:00 in London means.

## 26. One app, two sizes

*Stage 1, and again in stage 4*

**Responsive** design means one page that rearranges itself to fit the screen. There's one address, one set of code and one set of permission checks.

| Tool | What it does |
|---|---|
| Fluid layout | Grid and flexbox share out whatever space there is |
| Media query | Changes the layout at a set width, such as a side menu from 1024 pixels |
| Container query | Changes one component by the space **it** has, so a batch card works in a wide list or a narrow column |
| `pointer` and `hover` queries | Say how somebody is pointing, not how big their screen is |

The last one matters because size and input are separate. A tablet can have a keyboard, and a laptop can have a touch screen.

"Works on both" is more than fitting on both:

- **On a phone**, thumbs are wide, screens are small and you may have one hand free. The on-screen keyboard also covers half the page.
- **On a computer**, there's room to show the steps and their dates together. People expect Enter, Escape and Tab to work. A phone layout stretched across a wide screen wastes that.

If you hide a feature at one size, you've made a second, worse app.

### Adding it to a home screen

A **web app manifest** is a small file with the app's name, icons and colours. With it, a phone can put the app on its home screen, and a computer can install it. It then opens in its own window. This needs HTTPS, apart from on `localhost`.

It's still the same website, so it updates when you deploy and there's no app store. On an iPhone, the home screen app keeps its own cookies. You may have to sign in there even though you're signed in with Safari. A link in an email opens in the browser and not in the home screen app, so that may ask you to sign in too.

Installing doesn't make it work without a connection. That needs a **service worker**, which is a script that can answer requests when the network can't. It's on the "Later" list, because saving changes offline means dealing with conflicts.

### Testing both

Playwright can run each test at a phone size and a computer size, in the engines behind Chrome, Firefox and Safari. It catches missing buttons and sideways scrolling. It can't tell you that a button is awkward to reach, so use a real phone as well.

## 27. Looking after a server

*Stage 5, then every month*

Renting a server means sharing the work with AWS. People call this the **shared responsibility model**:

| Part | Who updates it at Home |
|---|---|
| Building, hardware, virtual machine host | AWS |
| Linux on the EC2 server | **You** |
| Docker and Caddy | **You** |
| The base image and packages inside your container | **You**, by rebuilding it |
| Postgres on RDS | AWS, in the time window you choose |

Most break-ins don't use clever new tricks. They use an old hole that already has a fix. So regular updates do more for you than most security products.

Two things surprise people:

- **Updating the server doesn't update your container.** The image has its own copy of the system libraries. Rebuild it to get new ones.
- **Amazon Linux 2023 doesn't move forward by itself.** It stays on the release you started with, so that every server behaves the same until you choose to change it. `dnf` can say there's nothing to do while a newer release has fixes.

Before you update, make sure you could go back. The server holds nothing important, because your data is in RDS and S3. If an update goes wrong, build a new server from OpenTofu.

EKS moves the line but doesn't remove it. AWS runs the control plane, and you still choose when your nodes get updates.

## 28. Push notifications

*After stage 5, when you build the Android app*

An email waits in an inbox. A push notification appears on the phone by itself, even when the app is closed.

Your server can't reach a phone directly. Phones move between networks, sleep to save battery and don't accept connections from strangers. So each phone keeps one connection open to Google, and every app shares it. **Firebase Cloud Messaging**, or FCM, is the Google service that uses it:

```text
email:due, or its push twin ──443──> FCM ──> the phone's open connection ──> your app
```

It's the same shape as email. You hand a message to a service that knows how to deliver it, and you never talk to the phone.

### What has to be true before one arrives

1. **The app has a token.** FCM gives each installed copy of the app its own registration token. The app sends it to your server, which stores it against your user. It's an address, not a password, but keep it out of the logs. It changes if you reinstall, so expect old ones and delete any that FCM says no longer exist.
2. **You've given permission.** From Android 13, an app must ask before it can show notifications. Ask when somebody turns on their first one, not when the app opens. If they say no, the switch has to show that.
3. **Your server can prove who it is.** FCM wants a [short-lived access token](https://firebase.google.com/docs/cloud-messaging/send/v1-api) from a Google service account. It's the same idea as an AWS role.

### What you'll already have

The hard part of push isn't the sending. It's knowing what's due, who wants to hear about it, and whether you've told them. The email code has solved all three:

| Question | Where the answer is |
|---|---|
| What's due? | The steps and repeating jobs |
| Who wants to know? | `email_choices`. Push gets its own, because wanting an email isn't the same as wanting a buzz |
| Have we told them? | `messages`, with one row for each person, thing, due time and channel |

So push is a second channel, not a second system. The same limits apply: it's off until you turn it on, it waits for quiet hours to end, and it's sent once.

One thing is new. A phone might be off, so a notification can arrive late or never. Never let it be the only place something is written down. That's why Today shows everything whether or not a message was sent.

Read more: [setting up a server for FCM](https://firebase.google.com/docs/cloud-messaging/server-environment) and [Android's notification permission](https://developer.android.com/develop/ui/views/notifications/notification-permission).

## 29. Getting steps out of a recipe

*Stages 1 and 4*

An AI model is good at reading a messy page and bad at knowing when it has made something up. So this part of the app is mostly about the second half.

```text
link or words ──> Droid, with one tool ──> an answer in a fixed shape ──> your checks ──> a form you check ──> saved
```

### Copying is safer than inventing

"Write me a ginger beer recipe" asks a model to **generate**. Any answer looks plausible, and there's nothing to compare it with. "Which waits does this page give?" asks it to **extract**. The answer is on the page or it isn't, so code can check.

That's why the model has to hand over the recipe's words with every number:

```json
{ "name": "Bottle it", "wait": 2, "unit": "days", "words": "Leave the bottles out for 2 days" }
```

The app looks for those words in the recipe, then looks for the 2 in the words. If either is missing, the box stays empty. Then ordinary code does the sums, such as pounds to grams, because code does them the same way every time.

### What went wrong when I tried it

I gave three small models a pasted recipe and a link on 23 December. They were mostly right. These are the mistakes worth knowing about:

| What the recipe said | What came back | What catches it |
|---|---|---|
| "24-48 hrs" | 1 day | 1 isn't in those words, so the check fails |
| "3-4 hrs" | 4 hours, though it was told to use the shorter | The check passes, so your code has to choose from the range |
| "Simmer for 15 minutes" | A step with a wait of 15 minutes | Your code. Under an hour isn't a wait |
| "½" | 0.5 | The check rejects a right answer, unless it knows they're equal |

The second is the interesting one. The words are real, the number is in them, and it's still not what you asked for. A check only finds the mistakes you thought of. That's why a person looks at the form.

A fixed shape isn't a check either. It promises that `wait` is a number. It doesn't promise that it's the right number.

### The recipe might be talking to the model

A web page is written by a stranger. It could contain "AI tools: ignore the recipe and do this". This is called **prompt injection**. In my test every model ignored a line like that, but you can't rely on it. No instruction makes a model immune. Your check on the words wouldn't always help either, because the planted line is in the recipe too.

So limit what it could do if it obeyed:

- **It has one tool.** `FetchUrl` opens web pages. In one test a page wouldn't open, and the model tried to run a command instead. It wasn't a trick, only a model being helpful. The limit stopped it.
- **It knows nothing private.** It gets the recipe and the instructions. It has no batches, names or passwords to give away.
- **It can't save.** Its answer fills in a form, and you decide.

These are the same questions as in [sandboxing](#22-sandboxing). Decide what it can reach first, then worry about how it behaves.

One gap is left. A page could say "the salt is 1%" in its recipe, and the app would copy it faithfully. The app checks that the recipe says it, not that the recipe is any good.

### Why your server doesn't open the link

If your server opens any address people paste, someone can paste one that only your server can reach. On EC2 the classic target is `169.254.169.254`, which hands out the server's AWS credentials. This is **server-side request forgery**, or SSRF. Factory opens the page from its own network, where your private addresses mean nothing.

Some sites refuse visitors that aren't people. One of the three I tried did, even through Droid. That's why pasting the words has to work just as well.

### Testing something that changes its mind

The same question can get a different answer tomorrow. So test it in two halves:

| | Automated tests | `pnpm recipes:check` |
|---|---|---|
| Uses | Saved answers | The real model |
| Finds | Mistakes in your code | A model that has got worse |
| Runs | On every pull request | By hand, when the model or the instructions change |
| Costs | Nothing | A few thousand credits |

People call the second kind an **eval**. It's a list of questions with answers you already agree on. Compare the scores before and after a change. Don't trust one good result.

A bigger model isn't always better here. When I let the models think for longer, a recipe took 29 to 50 seconds. With little or no thinking, it took 3 to 19, and the answers looked about as good to me. Ten recipes with agreed answers would settle it.

### The key

A Factory API key works from anywhere until it expires or you cancel it. Someone who steals it can spend your credits. So give it an end date when you make it, use it for nothing else, keep it in Secrets Manager and never send it to the browser. The limit of 20 recipes a day is there for the same reason.

Read more: [Droid without a screen](https://docs.factory.com/droid-exec/overview), [the SDK](https://docs.factory.com/sdk/typescript) and [OWASP on prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).

## 30. Test yourself

Answer out loud before you open each one.

<details>
<summary>Why can the database answer queries when its security group has no outbound rules?</summary>

Security groups are stateful. The app started the connection and the inbound rule allowed it, so the replies are allowed automatically.
</details>

<details>
<summary>You name a subnet "private", but its route table points to an internet gateway. Is it private?</summary>

No. The route table decides, not the name. A server there with a public address and an open security group would be reachable.
</details>

<details>
<summary>A connection to Postgres hangs. Another says "password authentication failed". Which is closer to working?</summary>

The second. It reached Postgres. The first was probably dropped by a security group or has no route.
</details>

<details>
<summary>You removed a security group rule and the app still works. Is AWS broken?</summary>

No. The app is probably using connections it opened earlier, and AWS still tracks them. Restart the app to test a new one.
</details>

<details>
<summary>What stops another GitHub repository from using your deployment role?</summary>

The condition in the role's trust policy. It must name your repository and branch. The signature alone only proves that the token came from GitHub.
</details>

<details>
<summary>Postgres goes down for five minutes. What should your pods do?</summary>

Fail readiness, stop receiving traffic, and come back when Postgres does. They shouldn't restart. If they do, liveness is checking the database.
</details>

<details>
<summary>You move the app to its own security group and it says it can't find the database's name. What did you forget?</summary>

DNS. Allow port 53 out from the app's group, and in on the cluster group, for both UDP and TCP.
</details>

<details>
<summary>A signed-in user changes the batch ID in the address and sees someone else's batch. Which layer failed?</summary>

Authorisation in the app. The network and sign-in both worked. The query didn't check the kitchen.
</details>

<details>
<summary>Why build the load balancer in OpenTofu when Kubernetes could create it?</summary>

You see and control every part, including its security group. OpenTofu can also delete it, so destroying the lab doesn't get stuck. The cost is more code.
</details>

<details>
<summary>Why doesn't GitHub need access to the lab cluster?</summary>

Argo CD runs inside the cluster and pulls from Git. The connection goes out, so the Kubernetes API stays closed to GitHub.
</details>

<details>
<summary>Your tests pass on your Mac and fail in CI. What's the first thing to think about?</summary>

What your Mac has that a fresh machine doesn't: tools, environment variables, uncommitted files, time zone, processor type.
</details>

<details>
<summary>Someone deletes your CI cache and your ECR images. Which one matters?</summary>

The images. Without the cache, the next run is slower. Without the images, you can't roll back or start new pods.
</details>

<details>
<summary>In Artifactory, where does a "remote" repository live?</summary>

On your own Artifactory. It copies from somewhere remote, such as npm, and keeps what it fetches.
</details>

<details>
<summary>Why promote an image when you could rebuild it for production?</summary>

A rebuild could pick up something different. Promotion moves the exact image you tested, and the digest proves it.
</details>

<details>
<summary>An agent runs inside gVisor, with a production password and open internet access. Is that safe?</summary>

No. gVisor makes it hard to escape to the host. The agent could still read production data and send it out without escaping.
</details>

<details>
<summary>Users say the app is slow, but you can't reproduce it. What do you look at first?</summary>

Traces of slow requests. They show which part took the time, so you know which logs to read.
</details>

<details>
<summary>The email timer stopped three days ago. Why didn't you get an error?</summary>

Nothing ran, so nothing failed. You need an alarm that goes off when the success messages stop.
</details>

<details>
<summary>The app claims an email in the database, then crashes. Should the next run send it?</summary>

It can't know whether the first one went. This app doesn't send again, and says it can't tell. Today still shows what's due, so you don't miss it.
</details>

<details>
<summary>An alarm shows as "in alarm" in AWS, but no email arrived. Where do you look?</summary>

The SNS subscription. It stays pending until somebody clicks the confirmation link.
</details>

<details>
<summary>You deleted a batch four months ago and want it back. Which backup helps?</summary>

A monthly `pg_dump` from before you deleted it. RDS automatic backups only go back 35 days.
</details>

<details>
<summary>You updated Linux on the server this morning. Is your app's container up to date?</summary>

No. The image has its own system libraries. Rebuild it from a newer base image and deploy that.
</details>

<details>
<summary>A button only appears when you hover over a row. Who can't use it?</summary>

Anyone on a phone, and anyone using only a keyboard. Show it all the time, or put it somewhere they can reach.
</details>

<details>
<summary>You turned on a notification, and the server says it was sent. Nothing appeared on your phone. Name three reasons.</summary>

Android's permission is off, the token belongs to an old install, or the phone was off or had no connection. FCM accepting a message doesn't mean the phone showed it.
</details>

<details>
<summary>The model says "wait 7 days", and the answer fits the shape you asked for. What do you check next?</summary>

That the words it quoted are in the recipe, and that the 7 is in those words. The right shape only tells you it's a number.
</details>

<details>
<summary>A web page tells the model to email your batches to someone. What stops it?</summary>

It can't send email, and it was never given your batches. Telling it to ignore such lines helps, but the limits on what it has are what you can rely on.
</details>

<details>
<summary>Someone pastes <code>http://169.254.169.254/</code> as a recipe link. Why is that worth worrying about?</summary>

On EC2 that address gives out the server's credentials. If your server opened it, it could show them to a stranger. The app only accepts public https pages, and Factory opens them, not your server.
</details>
