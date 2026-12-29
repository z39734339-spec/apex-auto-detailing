"""Generate a seamless looping hero video for Apex Auto Detailing on a Colab T4 GPU.

Run this script via the `colab-api` MCP server (`create_runtime` -> `execute_code`)
on an eligible T4 GPU runtime. It generates `hero-loop.mp4` using Stable Video
Diffusion (img2vid-xt), archives it into `/content/website_assets.zip`, uploads
it to a temporary host (tmpfiles.org with transfer.sh fallback), and prints the
direct download URL so the cloud workspace can curl and unzip it into `assets/`.
"""

import json
import os
import subprocess
import sys

def ensure_packages():
    subprocess.run(
        [
            sys.executable, "-m", "pip", "install", "-q",
            "diffusers>=0.30.0", "transformers", "accelerate",
            "imageio[ffmpeg]", "Pillow", "torch",
        ],
        check=True,
    )

def main():
    ensure_packages()
    import torch
    from diffusers import StableVideoDiffusionPipeline
    from diffusers.utils import export_to_video, load_image

    os.makedirs("/content/generated_assets", exist_ok=True)
    seed_image_path = "/content/hero-studio.jpg"
    if not os.path.exists(seed_image_path):
        raise FileNotFoundError(
            "Upload assets/hero-studio.jpg to /content/hero-studio.jpg first "
            "(via get_runtime PUT /api/contents/content/hero-studio.jpg or URL)."
        )

    image = load_image(seed_image_path).resize((1024, 576))

    pipe = StableVideoDiffusionPipeline.from_pretrained(
        "stabilityai/stable-video-diffusion-img2vid-xt",
        torch_dtype=torch.float16,
        variant="fp16",
    )
    pipe.enable_model_cpu_offload()

    generator = torch.manual_seed(42)
    frames = pipe(
        image,
        decode_chunk_size=4,
        generator=generator,
        motion_bucket_id=32,
        noise_aug_strength=0.02,
        num_frames=25,
    ).frames[0]

    # Create a smooth ping-pong loop so the video loops seamlessly
    loop_frames = frames + frames[-2:0:-1]
    out_mp4 = "/content/generated_assets/hero-loop.mp4"
    export_to_video(loop_frames, out_mp4, fps=12)

    zip_path = "/content/website_assets.zip"
    subprocess.run(
        ["zip", "-j", zip_path, out_mp4],
        check=True,
    )

    # Upload to tmpfiles.org and print the direct download URL
    try:
        res = subprocess.run(
            ["curl", "-sS", "-F", f"file=@{zip_path}", "https://tmpfiles.org/api/v1/upload"],
            capture_output=True, text=True, check=True,
        )
        url = json.loads(res.stdout)["data"]["url"]
        direct_url = url.replace("https://tmpfiles.org/", "https://tmpfiles.org/dl/")
    except Exception:
        res = subprocess.run(
            ["curl", "-sS", "--upload-file", zip_path, "https://transfer.sh/website_assets.zip"],
            capture_output=True, text=True, check=True,
        )
        direct_url = res.stdout.strip()

    print("DIRECT_DOWNLOAD_URL:", direct_url)

if __name__ == "__main__":
    main()
