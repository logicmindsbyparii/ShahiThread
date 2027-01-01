import { enquiryLink } from '../data/site'

export function Closing({ webgl }: { webgl: boolean }) {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative h-[130vh]">
      <div className="pin dusk flex items-end px-5 pb-7 md:px-12 md:pb-12 wide:items-center wide:px-12 wide:pb-0">
        {!webgl && <img src="/images/shirt-man.webp" alt="Olive linen shirt with a camp collar" className="absolute right-[12%] top-[16%] hidden h-[68%] wide:block" />}
        <div className="closing-copy w-full wide:max-w-[36vw]">
          <h2 id="contact-title" className="display raised headline">Find your linen</h2>
          <p className="body mt-4 wide:mt-5">Tell us your size and the colour you like. We will help you choose.</p>
          <a href={enquiryLink()} target="_blank" rel="noreferrer" className="button key mt-5 wide:mt-7">Message us on WhatsApp</a>
        </div>
      </div>
    </section>
  )
}
