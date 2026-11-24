export default function Footer() {
  return (
    <footer className="border-t">
      <div className="container flex h-14 items-center justify-between text-sm text-muted-foreground px-4 bg-card/60">
        <span>
          © {new Date().getFullYear()}{" "}
          <span className="font-medium text-foreground">Banuti Ranchers</span> · Aswa Ranch, Gulu
        </span>
        <span>
          Herd records, automatically in order.
        </span>
      </div>
    </footer>
  )
}
