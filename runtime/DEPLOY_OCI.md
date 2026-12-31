# Optional $0 inference host: Oracle Cloud Always Free

This is an optional deployment path for the self-hosted Brain runtime. It is not provisioned automatically and free capacity is not guaranteed.

## Free-tier shape

Oracle's official Always Free documentation currently lists Ampere A1 compute with a total allowance equivalent to **2 OCPUs and 12 GB RAM** in the account's home region. The allowance is subject to tenancy quotas and available capacity. Oracle may reclaim idle compute instances under its idle-resource policy. See the official Always Free resource page before creating anything.

This is a CPU-only starter host. The Qwen3 0.6B Q4 model is small enough to test on this class of machine, but response speed and quality will be limited compared with a GPU host.

## Provision safely

1. Create or sign in to an Oracle Cloud account and select the account's home region. From an Android phone, open Oracle Cloud Shell in the browser (use desktop-site mode if the console layout requires it). You can create an SSH key inside Cloud Shell and use that public key when creating the VM:
   ```sh
   ssh-keygen -t ed25519 -f ~/.ssh/vydralis_oci -N ""
   cat ~/.ssh/vydralis_oci.pub
   ```

2. Create a VM using an **Always Free Eligible** Ampere A1 shape. Keep the total allocation within 2 OCPUs and 12 GB RAM. Use an Ubuntu ARM64 image and paste the public key printed above into the SSH key field.
3. Create a budget alert and confirm the resource is marked **Always Free Eligible** before provisioning. Do not select paid shapes or paid storage.
4. Allow SSH only in the network security rules. Do not open ports 8000 or 8080 to the public internet.
5. Connect from Cloud Shell over SSH and install Docker Engine plus the Compose plugin on Ubuntu ARM64:

   ```sh
   ssh -i ~/.ssh/vydralis_oci ubuntu@<VM_PUBLIC_IP>
   sudo apt-get update
   sudo apt-get install -y ca-certificates curl python3-venv
   sudo install -m 0755 -d /etc/apt/keyrings
   sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
   sudo chmod a+r /etc/apt/keyrings/docker.asc
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release; echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
   sudo apt-get update
   sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
   ```

   Then clone this repository:
   ```sh
   git clone https://github.com/FloridaSheelman/VYDRALIS.git
   cd VYDRALIS/runtime
   ```

6. In the repository's `runtime` directory, run:

   ```sh
   chmod +x download-model.sh
   ./download-model.sh
   cp .env.example .env
   ```

7. Generate a strong runtime token with `openssl rand -hex 32` and replace the placeholder in `.env` using `nano .env`. Keep the runtime token private.

   - **No domain available (temporary testing):** use the Cloudflare Quick Tunnel profile. It needs no Cloudflare account token and creates a temporary `trycloudflare.com` URL.
   - **Custom domain available (stable tunnel):** create a named Cloudflare Tunnel in the dashboard, route a dedicated hostname to `http://runtime:8000`, and copy its token into `CLOUDFLARE_TUNNEL_TOKEN`.

8. Start the private runtime. For a temporary Quick Tunnel:

   ```sh
   sudo docker compose --env-file .env -f compose.yaml --profile quick-tunnel up -d --build
   sudo docker compose --env-file .env -f compose.yaml logs cloudflared-quick
   ```

   Copy the generated `https://....trycloudflare.com` URL. If you have a named tunnel instead, use `--profile tunnel` and the token in `.env`. Quick Tunnel URLs change when the tunnel restarts; update `BRAIN_RUNTIME_URL` in Worker secrets whenever that happens.

9. In Cloudflare Worker secrets, set:
   - `BRAIN_RUNTIME_URL` to the HTTPS tunnel hostname.
   - `BRAIN_RUNTIME_TOKEN` to the same strong runtime token.
   - `SUPABASE_SERVICE_ROLE_KEY` to the existing server-only Supabase service role secret.

10. Run the multilingual smoke test inside the private runtime container:

   ```sh
   sudo docker compose --env-file .env -f compose.yaml exec runtime python verify_runtime.py
   ```

   It checks real generation in seventeen languages and confirms the runtime health response. Then send an authenticated chat request through the Worker and check `/api/brain/status`.

## Cost and reliability warnings

- Keep all resources inside the Always Free quotas and verify the eligibility label in the console. Oracle can charge for resources outside those quotas.
- Always Free capacity may be unavailable in the home region. Do not switch to a paid shape to work around that without explicitly deciding on a budget.
- Free instances may be reclaimed when considered idle. This is suitable for development and testing, not a production availability guarantee.
- The 0.6B model is a small starter model, not a custom-trained VYDRALIS foundation model. It must be benchmarked for Tajik, Russian, English, coding and instruction-following before any public release.
